# Compatibilité des cartes Arduino pour Elunea

# Compatibilité des cartes Arduino pour Elunea

## Objectif

Elunea utilise un protocole de commandes commun : une ligne texte terminée par un retour à la ligne, à 115200 bauds par défaut. L'application n'a donc pas besoin de connaître les détails électriques de chaque carte pour envoyer PING, STOP, PIN, PWM, READ, ADC, SERVO, MOTOR ou STEPPER.

Le firmware adapte les broches et les transports au microcontrôleur. Le firmware universel est firmware/universal_robot/universal_robot.ino. Il vise les cartes dotées d'un cœur Arduino compatible (API Arduino standard setup/loop, GPIO et Stream/Serial) ; il n'est pas un binaire unique pour toutes les cartes et chaque FQBN produit sa propre compilation.

## Compatibilité sans liste prédéfinie

Elunea ne doit pas imposer une liste fixe de modèles. Le pont local interroge Arduino CLI pour découvrir les cartes connues des index et cores installés. Lorsqu'un utilisateur branche une carte inconnue d'Elunea, son FQBN peut être transmis au compilateur : Arduino CLI vérifie alors si le core sait la reconnaître. Aucun nom de carte n'a besoin d'être ajouté au code Elunea.

Cela ne signifie pas qu'un microcontrôleur quelconque peut exécuter le même binaire. Pour compiler, il faut un core Arduino ou un environnement compatible avec l'API Arduino (setup/loop, GPIO, Serial) et les bibliothèques nécessaires. Les cartes non-Arduino ou utilisant une API différente nécessitent un adaptateur de plateforme ou un firmware adapté.

La détection du port USB et l'identification du modèle sont deux opérations distinctes. Si le système ou le bootloader ne fournit pas d'identifiant exploitable, Elunea demande le FQBN ou laisse Arduino CLI diagnostiquer la cible. Le modèle n'est jamais deviné à partir du seul nom du port.

Le protocole de communication reste commun, mais les capacités physiques (PWM, ADC, servo, BLE, UART disponibles) et le brochage sont propres à chaque carte. Elunea doit lire les capacités déclarées par le firmware et ne doit pas supposer que toutes les broches ou tous les transports existent.

Le périmètre validé automatiquement s'élargit par familles : AVR (Uno/Nano/Mega), megaAVR (Nano Every), SAM (Due), SAMD (Nano 33 IoT), Renesas (UNO R4 Minima/WiFi), Mbed (Nano 33 BLE, Nano RP2040 Connect, GIGA) et RP2040 via le core Raspberry Pi Pico. Les cœurs ESP32 sont également testés sur plusieurs variantes dans les workflows dédiés. Ces essais de compilation confirment la compatibilité logicielle de ces cibles, pas le brochage d'un montage concret ni la présence de capteurs.

Les cœurs tiers peuvent être utilisés quand Arduino CLI les installe et que le firmware compile. Une carte inconnue doit être testée avec son FQBN exact ; si le cœur n'expose ni NUM_DIGITAL_PINS/PINS_COUNT, ni les informations PWM/analogiques nécessaires, Elunea échoue volontairement en mode fermé plutôt que d'inventer un brochage. Les pins au-delà de D48 sont acceptées par la validation série, puis limitées par la liste annoncée par le firmware connecté.

## Découverte et téléversement par Arduino CLI

Le panneau « Détecter et programmer une carte » utilise device-bridge/bridge.py sur le même ordinateur que le navigateur. Installe Python 3 et Arduino CLI, puis initialise les index et cores nécessaires :

```sh
arduino-cli core update-index
arduino-cli board listall --json
```

Installe ensuite le core du fabricant pour la carte à utiliser. Le format FQBN est `vendor:architecture:board`, avec des options de menu facultatives. La liste affichée par Elunea provient des plateformes/cores disponibles dans l'installation locale d'Arduino CLI ; elle n'est pas une liste figée d'Elunea.

Avant de lancer le pont, définis l'origine exacte du site. Exemple sous macOS/Linux :

```sh
export ELUNEA_ALLOWED_ORIGIN="https://flavien850.github.io"
python device-bridge/bridge.py
```

Sous PowerShell :

```powershell
$env:ELUNEA_ALLOWED_ORIGIN = "https://flavien850.github.io"
python device-bridge/bridge.py
```

Le pont écoute uniquement sur `127.0.0.1:8765` et affiche un jeton temporaire dans le terminal. Colle ce jeton dans Elunea, puis actualise la détection. Le jeton reste en mémoire dans la page et n'est pas enregistré dans le navigateur. Renseigne le FQBN et le port série exacts ; Elunea demande confirmation avant la compilation et le téléversement du firmware universel. Le core doit être installé localement. Un port non détecté automatiquement peut être renseigné manuellement.

Le pont local ne doit jamais être exposé sur le réseau public ou sur une interface réseau ouverte. Ne publie pas le jeton et ne le commite jamais dans Git.

## Schéma électrique IA et vérification des broches — V28

Dans « Robotique & appareils », l'encart « Conception assistée par IA » envoie la description au Chat multi-IA. La réponse doit fournir un bloc de données elunea-robot-plan avec :
- une carte cible, des composants identifiés par id et leurs broches ;
- une liste de connexions explicites avec source, destination, signal et couleur de fil ;
- les avertissements de tension, polarité, résistances, drivers et alimentation ;
- des actions proposées, éventuellement accompagnées d'un objet command structuré.

Le schéma ne dessine que les liaisons dont les deux extrémités correspondent à des composants ou aux broches de la carte. Une liaison manquante ou inconnue est signalée au lieu d'être inventée. Le texte du plan n'est pas une preuve de câblage réel.

Le firmware universel V28 annonce digitalPins, pwmPins et analogPins à partir des fonctions/constantes du core actif. Après connexion USB/BLE, l'application compare les broches du plan à ces capacités. Pour activer cette vérification, téléverse le firmware V28, puis déconnecte et reconnecte la carte. Un firmware ancien qui ne fournit pas ces listes permet encore le diagnostic manuel, mais les actions IA restent bloquées.

## Compilation sans téléversement

Le pont local distingue désormais deux opérations :
1. « Compiler et vérifier » appelle /api/compile. Arduino CLI vérifie le FQBN, prépare les bibliothèques BLE choisies et compile le sketch. Cette étape ne communique aucun binaire à la carte.
2. « Téléverser le firmware universel » appelle /api/upload après confirmation. Le bridge compile puis téléverse sur le port sélectionné.

Vérifie le journal de compilation avant de téléverser. Le bridge écoute exclusivement sur 127.0.0.1:8765 et conserve l'authentification par jeton local et l'origine HTTPS autorisée.

## Commandes proposées par l'IA et validation humaine

L'IA peut proposer des actions PIN, PWM, servo, moteur DC, moteur pas à pas et lectures capteurs. Chaque commande est affichée avec sa ligne de protocole et reste désactivée tant que :
- la carte n'est pas connectée ;
- le firmware n'a pas annoncé les commandes et tableaux de broches attendus ;
- la broche ou la plage ne correspond pas aux capacités déclarées.

Une action de sortie doit ensuite être lancée manuellement avec confirmation explicite. L'interface limite les moteurs DC proposés à ±30 % ; le firmware conserve un arrêt automatique de 2,5 s. STEPPER est limité à 400 pas. Le bouton STOP logiciel envoie STOP immédiatement lorsqu'une liaison est active. Il ne remplace jamais un arrêt d'urgence physique indépendant.

Pour moteur DC : driver H-bridge externe, alimentation moteur séparée, masse commune, zone dégagée et arrêt d'urgence matériel. Pour moteur pas à pas : driver STEP/DIR approprié et alimentation dimensionnée. Pour servomoteur : alimentation adaptée et masse commune. Aucune sortie GPIO ne doit alimenter directement un moteur.

## Transport USB/UART

USB/UART est le transport universel par défaut. La carte doit présenter un port série au système (USB natif ou convertisseur USB-série). Utiliser un câble USB de données. Le navigateur doit prendre en charge Web Serial ; une origine HTTPS et une autorisation du port sont nécessaires.

## Bluetooth LE (BLE)

Le bouton BLE d'Elunea utilise le Nordic UART Service (NUS) par défaut. Il accepte aussi un profil GATT personnalisé lorsque l'utilisateur fournit l'UUID du service, une caractéristique RX inscriptible et une caractéristique TX avec notifications ou indications. L'utilisateur peut choisir de rechercher tous les appareils, même ceux qui n'annoncent pas le service demandé. Le profil NUS standard expose :
- Service : 6e400001-b5a3-f393-e0a9-e50e24dcca9e
- RX (écriture depuis l'application) : 6e400002-b5a3-f393-e0a9-e50e24dcca9e
- TX (notifications vers l'application) : 6e400003-b5a3-f393-e0a9-e50e24dcca9e

Depuis le panneau de téléversement Elunea, choisir « Bluetooth LE NUS · ESP32 avec NimBLE » : le sketch active ELUNEA_ENABLE_BLE_NUS et le pont installe la bibliothèque NimBLE-Arduino 2.x sur l'ordinateur local.

Pour les cartes Arduino prises en charge par la bibliothèque officielle ArduinoBLE (par exemple Nano 33 BLE, Nano 33 IoT, MKR WiFi 1010, Uno WiFi Rev2, Nicla Sense ME et UNO R4 WiFi), choisir « Bluetooth LE NUS · carte compatible ArduinoBLE ». Elunea active ELUNEA_ENABLE_ARDUINO_BLE_NUS et installe ArduinoBLE automatiquement. Le Nano RP2040 Connect est également couvert par les compilations ArduinoBLE. La bibliothèque ArduinoBLE liste aussi Nano 33 BLE, Nano 33 IoT, MKR WiFi 1010, UNO WiFi Rev2, UNO R4 WiFi, GIGA R1 et Portenta H7 ; la disponibilité dépend du core et de la version de bibliothèque installés. Les deux options BLE natives (NimBLE et ArduinoBLE) sont mutuellement exclusives dans ce sketch.

ESP8266 (NodeMCU, Wemos D1 mini et variantes avec core Arduino ESP8266 installé) : USB/UART et PWM logiciel sont pris en charge. Le firmware masque volontairement les GPIO 6 à 11, généralement reliés à la mémoire flash sur ces modules. Les broches de démarrage (GPIO 0, 2 et 15) restent à vérifier selon le schéma de la carte. La radio ESP8266 ne fournit pas de BLE ; utiliser un module BLE-UART externe si nécessaire.

L'ESP32-S2 ne possède pas de radio BLE intégrée. Les familles C3 et S3 prennent en charge le BLE, mais pas le Bluetooth Classic SPP dans le core Arduino standard.

Pour une carte sans BLE, relier un module BLE-UART compatible NUS à un UART. Copier firmware/universal_robot/elunea_external_uart_config.example.h en elunea_external_uart_config.h, adapter le type de port et les broches RX/TX, puis activer ELUNEA_ENABLE_EXTERNAL_UART. Si un module utilise des UUID propriétaires au lieu de NUS, renseigner ses UUID dans « Bluetooth LE · profil personnalisé ». Le protocole série Elunea reste une ligne texte terminée par LF. Un appareil BLE dont le service ou les propriétés de caractéristiques sont incompatibles ne peut pas être piloté sans adaptateur.

## Bluetooth classique SPP

Le Bluetooth Classic SPP natif est destiné à l'ESP32 d'origine lorsque le core est compilé avec SPP et que ELUNEA_ENABLE_BT_CLASSIC est activé. Choisir « Bluetooth Classic SPP · ESP32 d’origine uniquement » dans le panneau de téléversement Elunea pour activer cette option sans modifier le sketch à la main. Ne pas supposer sa présence sur les autres variantes ESP32.

Un module SPP externe (HC-05/HC-06 selon la version) peut communiquer avec la carte via l'UART externe du firmware. Il faut d'abord associer le module avec le système d'exploitation. Le système crée généralement un port COM ou tty ; utiliser ce port avec le transport série lorsqu'il est proposé. Web Bluetooth est une API BLE et ne se connecte pas directement au SPP classique.

## Analogique et brochage

Les alias analogiques A0, A1, etc. ne correspondent pas aux mêmes numéros GPIO selon les cartes. Le firmware accepte les alias analogiques A0 à A15 lorsqu'ils sont définis par le core Arduino et les résout en numéros de broches de la variante active. Il expose aussi le nombre de broches/canaux lorsque le core fournit les constantes correspondantes. Vérifier le schéma officiel avant toute utilisation d'ADC, PWM ou MOTOR. Certains pins sont réservés au flash, au boot, à l'USB/JTAG, à la mémoire ou au convertisseur série.

Le firmware utilise NUM_DIGITAL_PINS ou PINS_COUNT, NUM_ANALOG_INPUTS, les alias A0…A15 ou PIN_A0…PIN_A15, les métadonnées digitalPinHasPWM/digitalPinToTimer du cœur et les macros de validité GPIO des SoC ESP32. Le core RP2040 expose analogWrite sur les broches GPIO valides ; le firmware inclut donc cette capacité dans la liste PWM. Il refuse les broches dont la validité ne peut pas être déterminée. Ces contrôles ne remplacent pas le schéma de la carte : des broches peuvent être réservées au boot, à la mémoire, au bus USB ou à d'autres périphériques. Ne jamais déduire le brochage du seul nom commercial d'une famille.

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
