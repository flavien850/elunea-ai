/*
 * Optional UART Bluetooth adapter example for the universal robot firmware.
 *
 * Copy this file to elunea_external_uart_config.h, then enable
 *   #define ELUNEA_ENABLE_EXTERNAL_UART 1
 * near the top of universal_robot.ino.
 *
 * Hardware UART example (boards with Serial1):
 *   #define ELUNEA_EXTERNAL_UART_STREAM Serial1
 *   #define ELUNEA_EXTERNAL_UART_BAUD 9600
 *
 * Software UART example (UNO/Nano; choose pins that do not conflict with
 * your motor driver, sensors, SPI, I2C or serial bootloader):
 *   #include <SoftwareSerial.h>
 *   static SoftwareSerial eluneaBluetooth(8, 9); // RX, TX
 *   #define ELUNEA_EXTERNAL_UART_STREAM eluneaBluetooth
 *   #define ELUNEA_EXTERNAL_UART_BAUD 9600
 *
 * Connect module TX -> MCU RX and module RX <- MCU TX.
 * Check voltage levels: many classic HC-05 boards have a 3.3 V RX input
 * even if their breakout board accepts 5 V power. Use a level shifter
 * where required. Do not connect a 5 V UART output directly to a 3.3 V MCU.
 *
 * For BLE, the adapter must expose the Nordic UART Service UUIDs used by
 * Elunea's browser UI. For Classic Bluetooth SPP, pair the module with the
 * computer and select its serial/COM port; Web Bluetooth does not speak SPP.
 */

// Example A: Hardware UART (uncomment and select for your board)
//#define ELUNEA_EXTERNAL_UART_STREAM Serial1
//#define ELUNEA_EXTERNAL_UART_BAUD 9600

// Example B: Software UART on AVR UNO/Nano (install SoftwareSerial)
//#include <SoftwareSerial.h>
//static SoftwareSerial eluneaBluetooth(8, 9); // RX, TX
//#define ELUNEA_EXTERNAL_UART_STREAM eluneaBluetooth
//#define ELUNEA_EXTERNAL_UART_BAUD 9600
