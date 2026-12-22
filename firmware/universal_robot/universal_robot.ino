/*
 * Elunea Universal Robot Firmware
 * Arduino-compatible cores: AVR, megaAVR, SAMD, Renesas RA, RP2040,
 * ESP32 and other cores exposing the standard Arduino GPIO/Serial API.
 *
 * Default transport: USB/UART Serial.
 * Optional BLE UART: install NimBLE-Arduino 2.x and uncomment
 *   #define ELUNEA_ENABLE_BLE_NUS 1
 * Optional Bluetooth Classic SPP: original ESP32 only; uncomment
 *   #define ELUNEA_ENABLE_BT_CLASSIC 1
 *
 * Motors must use a suitable external motor driver and separate supply.
 * A physical emergency stop must cut motor power independently.
 */

//#define ELUNEA_ENABLE_BLE_NUS 1           // ESP32 BLE via NimBLE-Arduino
//#define ELUNEA_ENABLE_ARDUINO_BLE_NUS 1   // Supported Arduino BLE boards via ArduinoBLE
//#define ELUNEA_ENABLE_BT_CLASSIC 1        // Original ESP32 only
//#define ELUNEA_ENABLE_EXTERNAL_UART 1     // Optional HC-05 / BLE-UART module

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS && defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  #error "Enable only one native BLE stack: NimBLE or ArduinoBLE."
#endif

#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC && ((defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS) || (defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS))
  #error "Use one native Bluetooth stack at a time; use an external UART module for a second transport."
#endif

#include <Arduino.h>
#include <stdio.h>
#include <string.h>

#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
  #include "elunea_external_uart_config.h"
  #ifndef ELUNEA_EXTERNAL_UART_STREAM
    #error "Define ELUNEA_EXTERNAL_UART_STREAM in elunea_external_uart_config.h"
  #endif
  #ifndef ELUNEA_EXTERNAL_UART_BAUD
    #define ELUNEA_EXTERNAL_UART_BAUD 9600
  #endif
#endif

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
  #if !defined(ARDUINO_ARCH_ESP32)
    #error "ELUNEA_ENABLE_BLE_NUS requires an ESP32-family Arduino core."
  #endif
  #if defined(CONFIG_IDF_TARGET_ESP32S2)
    #error "ESP32-S2 has no BLE radio. Use USB/UART or an external BLE module."
  #endif
  #include <NimBLEDevice.h>
#endif

#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
  #if !defined(ARDUINO_ARCH_ESP32) || !defined(CONFIG_BT_SPP_ENABLED)
    #error "Bluetooth Classic SPP is available here only on ESP32 builds with SPP enabled."
  #endif
  #include <BluetoothSerial.h>
  BluetoothSerial EluneaBT;
#endif

#if defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  #include <ArduinoBLE.h>
  static const char *ARDUINO_NUS_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
  static const char *ARDUINO_NUS_RX_UUID = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
  static const char *ARDUINO_NUS_TX_UUID = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
  BLEService arduinoNusService(ARDUINO_NUS_SERVICE_UUID);
  BLECharacteristic arduinoNusRx(ARDUINO_NUS_RX_UUID, BLEWrite | BLEWriteWithoutResponse, 128, false);
  BLECharacteristic arduinoNusTx(ARDUINO_NUS_TX_UUID, BLENotify | BLERead, 128, false);
  static String arduinoBleBuffer;
  static bool arduinoBleReady = false;
#endif

#if defined(__has_include)
  #if __has_include(<Servo.h>)
    #include <Servo.h>
    #define ELUNEA_HAS_SERVO 1
  #endif
#endif
#ifndef ELUNEA_HAS_SERVO
  #define ELUNEA_HAS_SERVO 0
#endif

static const uint32_t SERIAL_BAUD = 115200;
static const uint32_t MOTOR_TIMEOUT_MS = 2500;
static const uint8_t MAX_MOTORS = 4;
static const size_t MAX_LINE = 128;

struct MotorState {
  int pwmPin = -1;
  int dirPin = -1;
  uint32_t stopAt = 0;
};
MotorState motors[MAX_MOTORS];

#if ELUNEA_HAS_SERVO
Servo eluneaServo;
int eluneaServoPin = -1;
#endif

struct StepperState {
  bool active = false;
  bool stepHigh = false;
  int stepPin = -1;
  int dirPin = -1;
  int requested = 0;
  int completed = 0;
  int direction = 1;
  uint16_t halfPeriodUs = 1200;
  uint32_t nextEdgeAt = 0;
};
StepperState stepper;

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
static const char *NUS_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
static const char *NUS_RX_UUID      = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
static const char *NUS_TX_UUID      = "6e400003-b5a3-f393-e0a9-e50e";
NimBLECharacteristic *bleTx = nullptr;
static char bleRxQueue[256];
static volatile uint16_t bleHead = 0;
static volatile uint16_t bleTail = 0;
static portMUX_TYPE bleMux = portMUX_INITIALIZER_UNLOCKED;

static void queueBleBytes(const uint8_t *data, size_t length) {
  portENTER_CRITICAL(&bleMux);
  for (size_t i = 0; i < length; ++i) {
    uint16_t next = (uint16_t)((bleHead + 1) % sizeof(bleRxQueue));
    if (next == bleTail) break;
    bleRxQueue[bleHead] = (char)data[i];
    bleHead = next;
  }
  portEXIT_CRITICAL(&bleMux);
}

class EluneaNusRxCallbacks final : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic *characteristic, NimBLEConnInfo &connInfo) override {
    (void)connInfo;
    auto value = characteristic->getValue();
    queueBleBytes(reinterpret_cast<const uint8_t *>(value.data()), value.size());
  }
};

static EluneaNusRxCallbacks bleRxCallbacks;
#endif

static const char *boardName() {
#if defined(ARDUINO_AVR_UNO)
  return "Arduino Uno";
#elif defined(ARDUINO_AVR_NANO)
  return "Arduino Nano";
#elif defined(ARDUINO_AVR_MEGA2560)
  return "Arduino Mega 2560";
#elif defined(ARDUINO_ARCH_ESP32)
  #if defined(CONFIG_IDF_TARGET_ESP32C3)
    return "ESP32-C3";
  #elif defined(CONFIG_IDF_TARGET_ESP32S3)
    return "ESP32-S3";
  #elif defined(CONFIG_IDF_TARGET_ESP32S2)
    return "ESP32-S2";
  #elif defined(CONFIG_IDF_TARGET_ESP32C6)
    return "ESP32-C6";
  #elif defined(CONFIG_IDF_TARGET_ESP32H2)
    return "ESP32-H2";
  #elif defined(CONFIG_IDF_TARGET_ESP32P4)
    return "ESP32-P4";
  #elif defined(CONFIG_IDF_TARGET_ESP32)
    return "ESP32";
  #else
    return "ESP32-family (pin profile required)";
  #endif
#elif defined(ARDUINO_ARCH_SAMD)
  return "Arduino SAMD";
#elif defined(ARDUINO_ARCH_RENESAS)
  return "Arduino Renesas";
#elif defined(ARDUINO_ARCH_RP2040)
  return "RP2040";
#elif defined(ARDUINO_ARCH_STM32)
  return "STM32";
#elif defined(ARDUINO_ARCH_NRF52)
  return "Nordic nRF52";
#elif defined(ARDUINO_ARCH_MBED)
  return "Arduino mbed";
#else
  return "Arduino-compatible";
#endif
}

static bool safeDigitalPin(int pin) {
  if (pin < 2) return false;
#if defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32C3)
  return pin == 2 || pin == 3 || pin == 4 || pin == 5 || pin == 6 ||
         pin == 7 || pin == 10 || pin == 20 || pin == 21;
#elif defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32S3)
  // Conservative common GPIOs; confirm the exact S3 module pinout.
  return pin == 4 || pin == 5 || (pin >= 12 && pin <= 18) || pin == 21;
#elif defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32)
  return pin == 2 || pin == 4 || pin == 5 || pin == 13 || pin == 14 ||
         pin == 16 || pin == 17 || pin == 18 || pin == 19 || pin == 21 ||
         pin == 22 || pin == 23 || pin == 25 || pin == 26 || pin == 27 ||
         pin == 32 || pin == 33;
#elif defined(ARDUINO_ARCH_ESP32)
  // Unknown ESP32-family target: no GPIO output until an explicit profile is added.
  return false;
#elif defined(ARDUINO_AVR_MEGA2560)
  return pin <= 53;
#elif defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
  return pin <= 19;
#elif defined(NUM_DIGITAL_PINS)
  return pin < NUM_DIGITAL_PINS;
#else
  return false;
#endif
}

static bool safeAnalogPin(int pin) {
#if defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32)
  return (pin >= 32 && pin <= 39) || pin == 0 || pin == 2 || pin == 4 ||
         (pin >= 12 && pin <= 15) || (pin >= 25 && pin <= 27);
#elif defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32C3)
  return pin >= 0 && pin <= 5;
#elif defined(ARDUINO_ARCH_ESP32) && defined(CONFIG_IDF_TARGET_ESP32S3)
  return pin >= 1 && pin <= 20;
#elif defined(ARDUINO_AVR_MEGA2560)
  return pin >= 54 && pin <= 69;
#elif defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
  return pin >= 14 && pin <= 19;
#else
  // Other architectures need a board-specific analog pin map.
  return safeDigitalPin(pin);
#endif
}

static bool safePwmPin(int pin) {
  if (!safeDigitalPin(pin)) return false;
#if defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
  return pin == 3 || pin == 5 || pin == 6 || pin == 9 || pin == 10 || pin == 11;
#elif defined(ARDUINO_AVR_MEGA2560)
  return pin == 2 || pin == 3 || pin == 4 || pin == 5 || pin == 6 || pin == 7 ||
         pin == 8 || pin == 9 || pin == 10 || pin == 11 || pin == 12 || pin == 13 ||
         pin == 44 || pin == 45 || pin == 46;
#else
  // Other cores rely on their official pin map; check the selected board before wiring.
  return true;
#endif
}

static void sendLine(const String &message) {
  Serial.println(message);
#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
  if (EluneaBT.hasClient()) EluneaBT.println(message);
#endif
#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
  ELUNEA_EXTERNAL_UART_STREAM.println(message);
#endif
#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
  if (bleTx) {
    String payload = message + "\n";
    const uint8_t *bytes = reinterpret_cast<const uint8_t *>(payload.c_str());
    for (size_t offset = 0; offset < payload.length(); offset += 20) {
      size_t count = min((size_t)20, payload.length() - offset);
      bleTx->notify(bytes + offset, count);
      delay(6);
    }
  }
#endif
#if defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  if (arduinoBleReady) {
    String payload = message + "\n";
    const uint8_t *bytes = reinterpret_cast<const uint8_t *>(payload.c_str());
    for (size_t offset = 0; offset < payload.length(); offset += 20) {
      size_t count = min((size_t)20, payload.length() - offset);
      arduinoNusTx.writeValue(bytes + offset, (int)count);
    }
  }
#endif
}

static void reply(const char *type, bool ok, const String &detail = String()) {
  String message = "{\"type\":\"";
  message += type;
  message += "\",\"ok\":";
  message += ok ? "true" : "false";
  if (detail.length()) {
    message += ",\"detail\":\"";
    message += detail;
    message += "\"";
  }
  message += "}";
  sendLine(message);
}

static void sendHello() {
  String transports = "\"usb-serial\"";
#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
  transports += ",\"bt-classic-spp\"";
#endif
#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
  transports += ",\"ble-nus\"";
#endif
#if defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  transports += ",\"ble-nus-arduino\"";
#endif
  String message = "{\"type\":\"hello\",\"ok\":true,\"protocol\":\"ELUNEA/2\",";
  message += "\"board\":\"";
  message += boardName();
  message += "\",\"transports\":[";
  message += transports;
  message += "],\"commands\":[\"PING\",\"CAPS\",\"STOP\",\"PIN\",\"PWM\",\"READ\",\"ADC\",\"SERVO\",\"MOTOR\",\"STEPPER\"]}";
  sendLine(message);
}

static void stopAll() {
  for (uint8_t i = 0; i < MAX_MOTORS; ++i) {
    if (motors[i].pwmPin >= 0) analogWrite(motors[i].pwmPin, 0);
    if (motors[i].dirPin >= 0) digitalWrite(motors[i].dirPin, LOW);
    motors[i].stopAt = 0;
  }
  if (stepper.active || stepper.stepPin >= 0) {
    if (stepper.stepPin >= 0) digitalWrite(stepper.stepPin, LOW);
    stepper.active = false;
    stepper.stepHigh = false;
  }
#if ELUNEA_HAS_SERVO
  if (eluneaServo.attached()) eluneaServo.detach();
#endif
}

static void startMotor(int pwmPin, int dirPin, int speed) {
  int index = -1;
  for (uint8_t i = 0; i < MAX_MOTORS; ++i) {
    if (motors[i].pwmPin == pwmPin && motors[i].dirPin == dirPin) index = i;
  }
  if (index < 0) {
    for (uint8_t i = 0; i < MAX_MOTORS; ++i) {
      if (motors[i].pwmPin < 0) { index = i; break; }
    }
  }
  if (index < 0) { reply("error", false, "motor_limit"); return; }
  pinMode(pwmPin, OUTPUT);
  pinMode(dirPin, OUTPUT);
  digitalWrite(dirPin, speed >= 0 ? HIGH : LOW);
  analogWrite(pwmPin, map(abs(speed), 0, 100, 0, 255));
  motors[index].pwmPin = pwmPin;
  motors[index].dirPin = dirPin;
  motors[index].stopAt = speed == 0 ? 0 : millis() + MOTOR_TIMEOUT_MS;
  reply("motor", true, speed == 0 ? "stopped" : "auto_stop_2500ms");
}

static void handleLine(String command) {
  command.trim();
  if (!command.length()) return;

  if (command == "PING" || command == "CAPS") { sendHello(); return; }
  if (command == "STOP") { stopAll(); reply("stop", true, "all_outputs_stopped"); return; }

  int pin = -1, value = 0;
  int a = 0, b = 0, c = 0, d = 0, e = 0;

  if (sscanf(command.c_str(), "PIN:%d:%d", &pin, &value) == 2) {
    if (!safeDigitalPin(pin) || (value != 0 && value != 1)) {
      reply("error", false, "pin_or_value_not_supported"); return;
    }
    pinMode(pin, OUTPUT);
    digitalWrite(pin, value ? HIGH : LOW);
    reply("pin", true, "written");
    return;
  }

  if (sscanf(command.c_str(), "PWM:%d:%d", &pin, &value) == 2) {
    if (!safePwmPin(pin) || value < 0 || value > 255) {
      reply("error", false, "pwm_pin_or_value_not_supported"); return;
    }
    pinMode(pin, OUTPUT);
    analogWrite(pin, value);
    reply("pwm", true, "written");
    return;
  }

  if (sscanf(command.c_str(), "READ:%d", &pin) == 1 && command.startsWith("READ:")) {
    if (!safeDigitalPin(pin)) { reply("error", false, "input_pin_not_supported"); return; }
    pinMode(pin, INPUT);
    String message = "{\"type\":\"sensor\",\"ok\":true,\"mode\":\"digital\",\"pin\":";
    message += pin; message += ",\"value\":"; message += digitalRead(pin); message += "}";
    sendLine(message);
    return;
  }

  if (sscanf(command.c_str(), "ADC:%d", &pin) == 1 && command.startsWith("ADC:")) {
    if (!safeAnalogPin(pin)) { reply("error", false, "analog_pin_not_supported_for_this_board"); return; }
    String message = "{\"type\":\"sensor\",\"ok\":true,\"mode\":\"analog\",\"pin\":";
    message += pin; message += ",\"value\":"; message += analogRead(pin); message += "}";
    sendLine(message);
    return;
  }

  if (sscanf(command.c_str(), "MOTOR:%d:%d:%d", &a, &b, &c) == 3) {
    if (!safePwmPin(a) || !safeDigitalPin(b) || a == b || c < -100 || c > 100) {
      reply("error", false, "motor_pin_or_speed_not_supported"); return;
    }
    startMotor(a, b, c);
    return;
  }

  if (sscanf(command.c_str(), "STEPPER:%d:%d:%d:%d:%d", &a, &b, &c, &d, &e) == 5) {
    if (!safeDigitalPin(a) || !safeDigitalPin(b) || a == b || c < 1 || c > 400 ||
        (d != -1 && d != 1) || e < 800 || e > 3000) {
      reply("error", false, "stepper_parameters_not_supported"); return;
    }
    stepper.active = true;
    stepper.stepHigh = false;
    stepper.stepPin = a;
    stepper.dirPin = b;
    stepper.requested = c;
    stepper.completed = 0;
    stepper.direction = d;
    stepper.halfPeriodUs = (uint16_t)e;
    pinMode(a, OUTPUT);
    pinMode(b, OUTPUT);
    digitalWrite(a, LOW);
    digitalWrite(b, d > 0 ? HIGH : LOW);
    stepper.nextEdgeAt = micros();
    reply("stepper", true, "started_non_blocking");
    return;
  }

#if ELUNEA_HAS_SERVO
  if (sscanf(command.c_str(), "SERVO:%d:%d", &a, &b) == 2) {
    if (!safeDigitalPin(a) || b < 0 || b > 180) {
      reply("error", false, "servo_parameters_not_supported"); return;
    }
    if (eluneaServo.attached() && eluneaServoPin != a) eluneaServo.detach();
    if (!eluneaServo.attached()) { eluneaServo.attach(a); eluneaServoPin = a; }
    eluneaServo.write(b);
    reply("servo", true, "positioned");
    return;
  }
#else
  if (command.startsWith("SERVO:")) { reply("error", false, "servo_library_not_available_on_this_core"); return; }
#endif

  reply("error", false, "unknown_command");
}

static void consumeStream(Stream &stream, String &buffer) {
  while (stream.available()) {
    char ch = (char)stream.read();
    if (ch == '\n') { handleLine(buffer); buffer = ""; }
    else if (ch != '\r' && buffer.length() < MAX_LINE) buffer += ch;
    else if (buffer.length() >= MAX_LINE) buffer = "";
  }
}

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
static void consumeBleQueue(String &buffer) {
  for (;;) {
    char ch = 0;
    bool hasByte = false;
    portENTER_CRITICAL(&bleMux);
    if (bleTail != bleHead) {
      ch = bleRxQueue[bleTail];
      bleTail = (uint16_t)((bleTail + 1) % sizeof(bleRxQueue));
      hasByte = true;
    }
    portEXIT_CRITICAL(&bleMux);
    if (!hasByte) break;
    if (ch == '\n') { handleLine(buffer); buffer = ""; }
    else if (ch != '\r' && buffer.length() < MAX_LINE) buffer += ch;
    else if (buffer.length() >= MAX_LINE) buffer = "";
  }
}
#endif

static String serialBuffer;
#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
static String btBuffer;
#endif
#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
static String bleBuffer;
#endif
#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
static String externalUartBuffer;
#endif

void setup() {
  Serial.begin(SERIAL_BAUD);
  serialBuffer.reserve(MAX_LINE);
  sendHello();

#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
  EluneaBT.begin("Elunea-Robot");
#endif
#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
  ELUNEA_EXTERNAL_UART_STREAM.begin(ELUNEA_EXTERNAL_UART_BAUD);
#endif

#if defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  arduinoBleBuffer.reserve(MAX_LINE);
  if (BLE.begin()) {
    arduinoBleReady = true;
    BLE.setLocalName("Elunea-Robot");
    BLE.setDeviceName("Elunea-Robot");
    BLE.setAdvertisedService(arduinoNusService);
    arduinoNusService.addCharacteristic(arduinoNusRx);
    arduinoNusService.addCharacteristic(arduinoNusTx);
    BLE.addService(arduinoNusService);
    BLE.advertise();
  } else {
    Serial.println("ArduinoBLE init failed; USB/UART remains available.");
  }
#endif

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
  NimBLEDevice::init("Elunea-Robot");
  NimBLEServer *server = NimBLEDevice::createServer();
  server->advertiseOnDisconnect(true);
  NimBLEService *service = server->createService(NUS_SERVICE_UUID);
  bleTx = service->createCharacteristic(NUS_TX_UUID, NIMBLE_PROPERTY::NOTIFY);
  NimBLECharacteristic *bleRx = service->createCharacteristic(
    NUS_RX_UUID, NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_NR
  );
  bleRx->setCallbacks(&bleRxCallbacks);
  service->start();
  NimBLEDevice::getAdvertising()->addServiceUUID(NUS_SERVICE_UUID);
  NimBLEDevice::getAdvertising()->start();
#endif

  sendHello();
}

void loop() {
  consumeStream(Serial, serialBuffer);

#if defined(ELUNEA_ENABLE_ARDUINO_BLE_NUS) && ELUNEA_ENABLE_ARDUINO_BLE_NUS
  if (arduinoBleReady) {
    BLE.poll();
  }
  if (arduinoBleReady && arduinoNusRx.written()) {
    uint8_t bytes[128];
    int length = arduinoNusRx.valueLength();
    if (length > 0 && length <= (int)sizeof(bytes)) {
      int received = arduinoNusRx.readValue(bytes, length);
      for (int i = 0; i < received; ++i) {
        char ch = (char)bytes[i];
        if (ch == '\n') { handleLine(arduinoBleBuffer); arduinoBleBuffer = ""; }
        else if (ch != '\r' && arduinoBleBuffer.length() < MAX_LINE) arduinoBleBuffer += ch;
        else if (arduinoBleBuffer.length() >= MAX_LINE) arduinoBleBuffer = "";
      }
    }
  }
#endif

#if defined(ELUNEA_ENABLE_BT_CLASSIC) && ELUNEA_ENABLE_BT_CLASSIC
  consumeStream(EluneaBT, btBuffer);
#endif

#if defined(ELUNEA_ENABLE_BLE_NUS) && ELUNEA_ENABLE_BLE_NUS
  consumeBleQueue(bleBuffer);
#endif
#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
  consumeStream(ELUNEA_EXTERNAL_UART_STREAM, externalUartBuffer);
#endif

  for (uint8_t i = 0; i < MAX_MOTORS; ++i) {
    if (motors[i].stopAt && (int32_t)(millis() - motors[i].stopAt) >= 0) {
      analogWrite(motors[i].pwmPin, 0);
      digitalWrite(motors[i].dirPin, LOW);
      motors[i].stopAt = 0;
      reply("auto_stop", true, "motor_timeout");
    }
  }

  if (stepper.active && (int32_t)(micros() - stepper.nextEdgeAt) >= 0) {
    if (!stepper.stepHigh) {
      digitalWrite(stepper.stepPin, HIGH);
      stepper.stepHigh = true;
    } else {
      digitalWrite(stepper.stepPin, LOW);
      stepper.stepHigh = false;
      stepper.completed++;
      if (stepper.completed >= stepper.requested) {
        stepper.active = false;
        reply("stepper", true, "completed");
      }
    }
    stepper.nextEdgeAt = micros() + stepper.halfPeriodUs;
  }
}
