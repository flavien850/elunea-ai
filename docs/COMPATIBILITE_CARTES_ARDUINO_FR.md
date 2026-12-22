# Compatibilité des cartes Arduino pour Elunea

## Objectif

Elunea utilise un protocole de commandes commun : une ligne texte terminée par un retour à la ligne, à 115200 bauds par défaut. L'application n'a donc pas besoin de connaître les détails électriques de chaque carte pour envoyer PING, STOP, PIN, PWM, READ, ADC, SERVO, MOTOR ou STEPPER.

Le firmware adapte les broches et les transports au microcontrôleur. Le firmware universel est firmware/universal_robot/universal_robot.ino. L'ancien firmware V14 reste disponible pour les anciens montages Uno/Nano/Mega.

## Familles de cartes visées

Le pont Arduino CLI propose ces FQBN courants, sous réserve d'avoir installé le core correspondant :

| Famille | Exemples de profils |
| --- | --- |
| AVR | Uno, Mega 2560, Nano classique, Leonardo, Micro, Pro Mini |
| megaAVR | Uno WiFi Rev2, Nano Every |
| SAMD / SAM | MKR WiFi 1010, MKR Zero, MKR1000, Nano 33 IoT, Arduino Due |
| Renesas | UNO R4 WiFi, UNO R4 Minima |
| Arduino mbed | Nano 33 BLE, Nano RP2040 Connect, GIGA R1 WiFi |
| ESP32 | ESP32 classique, C3, S2, S3, C6, Nano ESP32, ESP32-CAM |
| Cores tiers | RP2040 Pico, ESP8266 NodeMCU, Seeed XIAO M0, STM32 Nucleo 64 |

Pour les autres cartes, ajouter le FQBN exact à la variable ELUNEA_EXTRA_FQBNS du pont local. Le core doit être installé dans Arduino CLI avant compilation. Un FQBN dans la liste n'est pas une validation physique de la carte.

## Transport USB/UART

USB/UART est le transport universel par défaut. La carte doit présenter un port série au système (USB natif ou convertisseur USB-série). Utiliser un câble USB de données. Le navigateur doit prendre en charge Web Serial ; une origine HTTPS et une autorisation du port sont nécessaires.

## Bluetooth LE (BLE)

Le bouton BLE d'Elunea cherche le Nordic UART Service (NUS) et non n'importe quel périphérique Bluetooth. Le périphérique doit exposer :
- Service : 6e400001-b5a3-f393-e0a9-e50e24dcca9e
- RX (écriture depuis l'application) : 6e400002-b5a3-f393-e0a9-e50e24dcca9e
- TX (notifications vers l'application) : 6e400003-b5a3-f393-e0a9-e50e24dcca9e

Pour activer le BLE natif sur un ESP32 compatible, installer NimBLE-Arduino 2.x et décommenter ELUNEA_ENABLE_BLE_NUS dans universal_robot.ino.

Pour les cartes Arduino prises en charge par la bibliothèque officielle ArduinoBLE (par exemple Nano 33 BLE, Nano 33 IoT, MKR WiFi 1010, Uno WiFi Rev2, Nicla Sense ME et UNO R4 WiFi), installer ArduinoBLE et activer ELUNEA_ENABLE_ARDUINO_BLE_NUS. Le Nano RP2040 Connect dispose aussi d'un module radio BLE, mais vérifier la prise en charge du core et de la bibliothèque avant compilation. Les deux options BLE natives sont mutuellement exclusives dans ce sketch.

L'ESP32-S2 ne possède pas de radio BLE intégrée. Les familles C3 et S3 prennent en charge le BLE, mais pas le Bluetooth Classic SPP dans le core Arduino standard.

Pour une carte sans BLE, relier un module BLE-UART compatible NUS à un UART. Copier firmware/universal_robot/elunea_external_uart_config.example.h en elunea_external_uart_config.h, adapter le type de port et les broches RX/TX, puis activer ELUNEA_ENABLE_EXTERNAL_UART. Si un module utilise des UUID propriétaires au lieu de NUS, son profil GATT devra être ajouté dans l'interface.

## Bluetooth classique SPP

Le Bluetooth Classic SPP natif est destiné à l'ESP32 d'origine lorsque le core est compilé avec SPP et que ELUNEA_ENABLE_BT_CLASSIC est activé. Ne pas supposer sa présence sur les autres variantes ESP32.

Un module SPP externe (HC-05/HC-06 selon la version) peut communiquer avec la carte via l'UART externe du firmware. Il faut d'abord associer le module avec le système d'exploitation. Le système crée généralement un port COM ou tty ; utiliser ce port avec le transport série lorsqu'il est proposé. Web Bluetooth est une API BLE et ne se connecte pas directement au SPP classique.

## Analogique et brochage

Les alias analogiques A0, A1, etc. ne correspondent pas aux mêmes numéros GPIO selon les cartes. Le firmware universel attend le numéro de broche réel correspondant au profil de la carte. Vérifier le schéma officiel de la carte avant d'utiliser ADC, PWM ou MOTOR. Certains pins sont réservés au flash, au boot, à l'USB/JTAG, à la mémoire ou au convertisseur série.

Le firmware refuse certaines sorties si la famille ESP32 n'est pas reconnue. Ajouter un profil de brochage explicite avant d'autoriser ces sorties. Ne jamais deviner le brochage à partir du seul nom commercial « ESP32 ».

## Limites fonctionnelles

READ et ADC effectuent actuellement une lecture ponctuelle. Le protocole commun n'implémente pas encore une télémétrie continue de tous les capteurs. Le message hello décrit les capacités du firmware mais ne détecte pas automatiquement les composants physiquement branchés. Le schéma d'Elunea doit rester présenté comme un plan basé sur la description utilisateur jusqu'à vérification du câblage.

Le déplacement précis d'un robot à roues nécessite des encodeurs et une calibration ; une durée moteur ne garantit pas une distance exacte. Une IMU peut aider à mesurer le cap et la rotation.

## Sécurité

- Ne jamais alimenter un moteur depuis un GPIO.
- Utiliser un driver moteur dimensionné pour le courant de blocage et une alimentation adaptée.
- Installer un arrêt d'urgence physique indépendant qui coupe l'alimentation des moteurs.
- Tester d'abord sans moteur, puis roues levées et à vitesse réduite.
- Respecter les niveaux logiques 3,3 V / 5 V et utiliser un convertisseur de niveau lorsque nécessaire.
- Le STOP logiciel et l'arrêt par perte Bluetooth ne remplacent jamais l'arrêt d'urgence matériel.
