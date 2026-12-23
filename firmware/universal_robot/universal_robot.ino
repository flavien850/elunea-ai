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
#if defined(ARDUINO_ARCH_ESP32)
  #include <driver/gpio.h>
#endif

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
  bool continuous = false;
  bool stepHigh = false;
  int stepPin = -1;
  int dirPin = -1;
  int requested = 0;
  int completed = 0;
  int direction = 1;
  int speedStepsPerSecond = 0;
  uint16_t halfPeriodUs = 1200;
  uint32_t nextEdgeAt = 0;
  uint32_t lastCommandAt = 0;
};
StepperState stepper;
static const uint32_t STEPPER_VELOCITY_WATCHDOG_MS = 300;

struct SensorStreamState {
  bool active = false;
  bool analog = false;
  int pin = -1;
  uint16_t intervalMs = 100;
  uint32_t nextSampleAt = 0;
};
SensorStreamState sensorStream;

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
    return "ESP32-compatible";
  #endif
#elif defined(ARDUINO_BOARD)
  return ARDUINO_BOARD;
#elif defined(ARDUINO_VARIANT)
  return ARDUINO_VARIANT;
#else
  return "Arduino-compatible";
#endif
}

static const char *architectureName() {
#if defined(ARDUINO_ARCH_AVR)
  return "AVR";
#elif defined(ARDUINO_ARCH_MEGAAVR)
  return "megaAVR";
#elif defined(ARDUINO_ARCH_SAMD)
  return "SAMD";
#elif defined(ARDUINO_ARCH_SAM)
  return "SAM";
#elif defined(ARDUINO_ARCH_RENESAS)
  return "Renesas";
#elif defined(ARDUINO_ARCH_ESP32)
  return "ESP32";
#elif defined(ARDUINO_ARCH_ESP8266)
  return "ESP8266";
#elif defined(ARDUINO_ARCH_RP2040)
  return "RP2040";
#elif defined(ARDUINO_ARCH_STM32)
  return "STM32";
#elif defined(ARDUINO_ARCH_NRF52)
  return "nRF52";
#elif defined(ARDUINO_ARCH_MBED)
  return "mbed";
#else
  return "Arduino-API";
#endif
}

static bool safeInputPin(int pin) {
  if (pin < 2) return false;
#if defined(ARDUINO_ARCH_ESP32)
  return GPIO_IS_VALID_GPIO(pin);
#elif defined(ARDUINO_ARCH_ESP8266)
  return pin < NUM_DIGITAL_PINS && !(pin >= 6 && pin <= 11);
#elif defined(NUM_DIGITAL_PINS)
  return pin < NUM_DIGITAL_PINS;
#elif defined(PINS_COUNT)
  return pin < PINS_COUNT;
#else
  return false;
#endif
}

static bool safeDigitalPin(int pin) {
  if (pin < 2) return false;
#if defined(ARDUINO_ARCH_ESP32)
  return GPIO_IS_VALID_OUTPUT_GPIO(pin);
#elif defined(ARDUINO_ARCH_ESP8266)
  return pin < NUM_DIGITAL_PINS && !(pin >= 6 && pin <= 11);
#elif defined(NUM_DIGITAL_PINS)
  return pin < NUM_DIGITAL_PINS;
#elif defined(PINS_COUNT)
  return pin < PINS_COUNT;
#else
  return false;
#endif
}

static int analogPinFromChannel(int channel) {
  switch (channel) {
#if defined(A0)
    case 0: return A0;
#elif defined(PIN_A0)
    case 0: return PIN_A0;
#endif
#if defined(A1)
    case 1: return A1;
#elif defined(PIN_A1)
    case 1: return PIN_A1;
#endif
#if defined(A2)
    case 2: return A2;
#elif defined(PIN_A2)
    case 2: return PIN_A2;
#endif
#if defined(A3)
    case 3: return A3;
#elif defined(PIN_A3)
    case 3: return PIN_A3;
#endif
#if defined(A4)
    case 4: return A4;
#elif defined(PIN_A4)
    case 4: return PIN_A4;
#endif
#if defined(A5)
    case 5: return A5;
#elif defined(PIN_A5)
    case 5: return PIN_A5;
#endif
#if defined(A6)
    case 6: return A6;
#elif defined(PIN_A6)
    case 6: return PIN_A6;
#endif
#if defined(A7)
    case 7: return A7;
#elif defined(PIN_A7)
    case 7: return PIN_A7;
#endif
#if defined(A8)
    case 8: return A8;
#elif defined(PIN_A8)
    case 8: return PIN_A8;
#endif
#if defined(A9)
    case 9: return A9;
#elif defined(PIN_A9)
    case 9: return PIN_A9;
#endif
#if defined(A10)
    case 10: return A10;
#elif defined(PIN_A10)
    case 10: return PIN_A10;
#endif
#if defined(A11)
    case 11: return A11;
#elif defined(PIN_A11)
    case 11: return PIN_A11;
#endif
#if defined(A12)
    case 12: return A12;
#elif defined(PIN_A12)
    case 12: return PIN_A12;
#endif
#if defined(A13)
    case 13: return A13;
#elif defined(PIN_A13)
    case 13: return PIN_A13;
#endif
#if defined(A14)
    case 14: return A14;
#elif defined(PIN_A14)
    case 14: return PIN_A14;
#endif
#if defined(A15)
    case 15: return A15;
#elif defined(PIN_A15)
    case 15: return PIN_A15;
#endif
    default:
#if defined(analogInputToDigitalPin) && defined(NUM_ANALOG_INPUTS)
      if (channel >= 0 && channel < NUM_ANALOG_INPUTS) return analogInputToDigitalPin(channel);
#endif
      return -1;
  }
}

static bool safeAnalogPin(int pin) {
  for (int channel = 0; channel < 16; ++channel) {
    if (analogPinFromChannel(channel) == pin && pin >= 0) return true;
  }
#if defined(analogInputToDigitalPin) && defined(NUM_ANALOG_INPUTS)
  for (int channel = 0; channel < NUM_ANALOG_INPUTS; ++channel) {
    if (analogInputToDigitalPin(channel) == pin && pin >= 0) return true;
  }
#endif
  return false;
}

static bool safePwmPin(int pin) {
  if (!safeDigitalPin(pin)) return false;
#if defined(digitalPinHasPWM)
  return digitalPinHasPWM(pin);
#elif defined(digitalPinToTimer) && defined(NOT_ON_TIMER)
  return digitalPinToTimer(pin) != NOT_ON_TIMER;
#elif defined(ARDUINO_ARCH_ESP32)
  return true; // Arduino-ESP32 maps analogWrite to LEDC on valid output GPIOs.
#elif defined(ARDUINO_ARCH_RP2040)
  return true; // RP2040 Arduino cores expose analogWrite PWM on valid GPIO pins.
#elif defined(ARDUINO_ARCH_ESP8266)
  return true; // ESP8266 core implements analogWrite with software PWM on GPIO 0..16.
#else
  return false; // Fail closed when this core cannot expose PWM capability metadata.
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
#if defined(ELUNEA_ENABLE_EXTERNAL_UART) && ELUNEA_ENABLE_EXTERNAL_UART
  transports += ",\"uart-external\"";
#endif

  // Publish only pins that the active Arduino core itself reports as usable.
  String digitalPins = "[";
  bool firstDigital = true;
#if defined(NUM_DIGITAL_PINS)
  for (int pin = 2; pin < NUM_DIGITAL_PINS; ++pin) {
    if (!safeDigitalPin(pin)) continue;
    if (!firstDigital) digitalPins += ",";
    digitalPins += pin;
    firstDigital = false;
  }
#elif defined(PINS_COUNT)
  for (int pin = 2; pin < PINS_COUNT; ++pin) {
    if (!safeDigitalPin(pin)) continue;
    if (!firstDigital) digitalPins += ",";
    digitalPins += pin;
    firstDigital = false;
  }
#elif defined(ARDUINO_ARCH_ESP32)
  for (int pin = 2; pin <= 48; ++pin) {
    if (!safeDigitalPin(pin)) continue;
    if (!firstDigital) digitalPins += ",";
    digitalPins += pin;
    firstDigital = false;
  }
#endif
  digitalPins += "]";

  String pwmPins = "[";
  bool firstPwm = true;
#if defined(NUM_DIGITAL_PINS)
  for (int pin = 2; pin < NUM_DIGITAL_PINS; ++pin) {
    if (!safePwmPin(pin)) continue;
    if (!firstPwm) pwmPins += ",";
    pwmPins += pin;
    firstPwm = false;
  }
#elif defined(PINS_COUNT)
  for (int pin = 2; pin < PINS_COUNT; ++pin) {
    if (!safePwmPin(pin)) continue;
    if (!firstPwm) pwmPins += ",";
    pwmPins += pin;
    firstPwm = false;
  }
#elif defined(ARDUINO_ARCH_ESP32)
  for (int pin = 2; pin <= 48; ++pin) {
    if (!safePwmPin(pin)) continue;
    if (!firstPwm) pwmPins += ",";
    pwmPins += pin;
    firstPwm = false;
  }
#endif
  pwmPins += "]";

  String analogPins = "[";
  bool firstAnalog = true;
  int analogLimit = 16;
#if defined(NUM_ANALOG_INPUTS)
  if (NUM_ANALOG_INPUTS > analogLimit) analogLimit = NUM_ANALOG_INPUTS;
#endif
  for (int channel = 0; channel < analogLimit; ++channel) {
    int pin = analogPinFromChannel(channel);
    if (pin < 0 || !safeAnalogPin(pin)) continue;
    if (!firstAnalog) analogPins += ",";
    analogPins += "{\"channel\":";
    analogPins += channel;
    analogPins += ",\"pin\":";
    analogPins += pin;
    analogPins += "}";
    firstAnalog = false;
  }
  analogPins += "]";

  String message = "{\"type\":\"hello\",\"ok\":true,\"protocol\":\"ELUNEA/2\",";
  message += "\"board\":\"";
  message += boardName();
  message += "\",\"architecture\":\"";
  message += architectureName();
  message += "\",\"pinModel\":\"arduino-core\",\"digitalPinCount\":";
#if defined(NUM_DIGITAL_PINS)
  message += NUM_DIGITAL_PINS;
#elif defined(PINS_COUNT)
  message += PINS_COUNT;
#else
  message += "null";
#endif
  message += ",\"digitalPins\":";
  message += digitalPins;
  message += ",\"pwmPins\":";
  message += pwmPins;
  message += ",\"analogPins\":";
  message += analogPins;
  message += ",\"analogChannels\":";
#if defined(NUM_ANALOG_INPUTS)
  message += NUM_ANALOG_INPUTS;
#else
  message += "null";
#endif
  message += ",\"servo\":";
  message += ELUNEA_HAS_SERVO ? "true" : "false";
  message += ",\"transports\":[";
  message += transports;
  message += "],\"commands\":[\"PING\",\"CAPS\",\"STOP\",\"PIN\",\"PWM\",\"READ\",\"ADC\",\"SERVO\",\"MOTOR\",\"STEPPER\",\"STEPPER_V\",\"STREAM\"]}";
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
    stepper.continuous = false;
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
  analogWrite(pwmPin, map(abs(speed), 0, 30, 0, 255));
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

  if (command == "STREAM:OFF") {
    sensorStream.active = false;
    reply("stream", true, "stopped");
    return;
  }
  char streamMode = 0;
  if (sscanf(command.c_str(), "STREAM:%d:%c:%d", &a, &streamMode, &c) == 3 &&
      command.startsWith("STREAM:")) {
    const bool analogMode = streamMode == 'A';
    const bool digitalMode = streamMode == 'D';
    if ((!analogMode && !digitalMode) || c < 50 || c > 2000 ||
        (analogMode && !safeAnalogPin(a)) ||
        (digitalMode && !safeInputPin(a))) {
      reply("error", false, "sensor_stream_parameters_not_supported");
      return;
    }
    sensorStream.active = true;
    sensorStream.analog = analogMode;
    sensorStream.pin = a;
    sensorStream.intervalMs = (uint16_t)c;
    sensorStream.nextSampleAt = millis();
    reply("stream", true, "started");
    return;
  }

  if (sscanf(command.c_str(), "STEPPER_V:%d:%d:%d", &a, &b, &c) == 3 &&
      command.startsWith("STEPPER_V:")) {
    if (!safeDigitalPin(a) || !safeDigitalPin(b) || a == b || c < -200 || c > 200) {
      reply("error", false, "stepper_velocity_parameters_not_supported");
      return;
    }
    if (c == 0) {
      if (stepper.active && stepper.continuous &&
          stepper.stepPin == a && stepper.dirPin == b) {
        digitalWrite(stepper.stepPin, LOW);
        stepper.active = false;
        stepper.continuous = false;
        stepper.stepHigh = false;
      }
      reply("stepper_velocity", true, "stopped");
      return;
    }
    stepper.active = true;
    stepper.continuous = true;
    stepper.stepHigh = false;
    stepper.stepPin = a;
    stepper.dirPin = b;
    stepper.requested = 0;
    stepper.completed = 0;
    stepper.direction = c > 0 ? 1 : -1;
    stepper.speedStepsPerSecond = c;
    const uint16_t requestedHalfPeriod = (uint16_t)(500000L / abs(c));
    stepper.halfPeriodUs = max((uint16_t)1000, requestedHalfPeriod);
    stepper.lastCommandAt = millis();
    pinMode(a, OUTPUT);
    pinMode(b, OUTPUT);
    digitalWrite(a, LOW);
    digitalWrite(b, c > 0 ? HIGH : LOW);
    stepper.nextEdgeAt = micros();
    reply("stepper_velocity", true, "watchdog_300ms");
    return;
  }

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
    if (!safeInputPin(pin)) { reply("error", false, "input_pin_not_supported"); return; }
    pinMode(pin, INPUT);
    String message = "{\"type\":\"sensor\",\"ok\":true,\"mode\":\"digital\",\"pin\":";
    message += pin; message += ",\"value\":"; message += digitalRead(pin); message += "}";
    sendLine(message);
    return;
  }

  int analogChannel = -1;
  if (sscanf(command.c_str(), "ADC:A%d", &analogChannel) == 1 &&
      command.startsWith("ADC:A")) {
    pin = analogPinFromChannel(analogChannel);
  } else if (sscanf(command.c_str(), "ADC:%d", &pin) != 1) {
    pin = -1;
  }
  if (command.startsWith("ADC:")) {
    if (pin < 0 || !safeAnalogPin(pin)) {
      reply("error", false, "analog_pin_not_supported_for_this_board"); return;
    }
    String message = "{\"type\":\"sensor\",\"ok\":true,\"mode\":\"analog\",\"pin\":";
    message += pin; message += ",\"value\":"; message += analogRead(pin); message += "}";
    sendLine(message);
    return;
  }

  if (sscanf(command.c_str(), "MOTOR:%d:%d:%d", &a, &b, &c) == 3) {
    if (!safePwmPin(a) || !safeDigitalPin(b) || a == b || c < -30 || c > 30) {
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
    stepper.continuous = false;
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

  if (stepper.active && stepper.continuous &&
      (uint32_t)(millis() - stepper.lastCommandAt) >= STEPPER_VELOCITY_WATCHDOG_MS) {
    digitalWrite(stepper.stepPin, LOW);
    stepper.active = false;
    stepper.continuous = false;
    stepper.stepHigh = false;
    reply("stepper_velocity", true, "watchdog_timeout");
  }

  if (stepper.active && (int32_t)(micros() - stepper.nextEdgeAt) >= 0) {
    if (!stepper.stepHigh) {
      digitalWrite(stepper.stepPin, HIGH);
      stepper.stepHigh = true;
    } else {
      digitalWrite(stepper.stepPin, LOW);
      stepper.stepHigh = false;
      if (!stepper.continuous) {
        stepper.completed++;
        if (stepper.completed >= stepper.requested) {
          stepper.active = false;
          reply("stepper", true, "completed");
        }
      }
    }
    stepper.nextEdgeAt = micros() + stepper.halfPeriodUs;
  }

  if (sensorStream.active && (int32_t)(millis() - sensorStream.nextSampleAt) >= 0) {
    const int sample = sensorStream.analog
      ? analogRead(sensorStream.pin)
      : digitalRead(sensorStream.pin);
    String message = "{\"type\":\"sensor\",\"ok\":true,\"mode\":\"";
    message += sensorStream.analog ? "analog" : "digital";
    message += "\",\"pin\":";
    message += sensorStream.pin;
    message += ",\"value\":";
    message += sample;
    message += ",\"stream\":true,\"timeMs\":";
    message += millis();
    message += "}";
    sendLine(message);
    sensorStream.nextSampleAt = millis() + sensorStream.intervalMs;
  }
}
