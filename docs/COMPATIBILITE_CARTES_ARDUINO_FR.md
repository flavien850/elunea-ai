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

## Pilotage IA en direct sans re-téléversement — V33

Le firmware universel Elunea expose le protocole ELUNEA/2 sur USB/UART et, lorsque le transport est activé dans le firmware, Bluetooth LE UART/NUS. Après le premier téléversement du sketch universel depuis Arduino IDE, Elunea n'a pas besoin de recompiler ni de re-téléverser le programme pour chaque action.

Le flux est le suivant :
1. Ouvrir le sketch universel dans Arduino IDE, sélectionner la carte et le port, puis faire Vérifier et Téléverser une seule fois.
2. Connecter la carte à la page Elunea par USB/UART ou par un module BLE UART compatible NUS.
3. Le firmware répond à PING/CAPS avec ses broches numériques, PWM, analogiques et commandes prises en charge.
4. Le Chat IA produit un bloc de plan structuré. Les commandes candidates sont contrôlées contre les capacités réelles de la carte.
5. Le panneau V33 peut envoyer la séquence des commandes valides après une confirmation humaine. Les commandes passent directement par le port série ou BLE déjà connecté ; aucune compilation ou écriture de flash n'a lieu.
6. Les réponses firmware et lectures capteurs sont renvoyées à l'interface et à la console. STOP interrompt une séquence et envoie l'arrêt logiciel.

Le validateur et le firmware appliquent des limites : moteur DC ±30 % et arrêt automatique après 2,5 s ; stepper limité à 400 pas. Les commandes ne peuvent utiliser que les broches annoncées par le firmware connecté. Les actions de mouvement nécessitent un driver adapté, une alimentation séparée, une zone dégagée et un arrêt d'urgence physique indépendant. Le STOP logiciel ne remplace jamais cet arrêt matériel.

La page web ne peut pas déclencher ni contrôler directement l'application Arduino IDE du système d'exploitation. Le sketch initial ou un nouveau programme personnalisé doit donc être ouvert, vérifié et téléversé dans Arduino IDE. Le pilotage direct après ce premier téléversement est indépendant du cycle compilation/téléversement.

## Catalogue et programmation depuis Arduino IDE — V32

Le parcours normal d'Elunea n'exige aucun logiciel supplémentaire : pas de Python, pas d'Arduino CLI séparé, pas de pont local et aucune installation automatique de cœur ou de bibliothèque.

Le sélecteur Elunea charge le catalogue officiel Arduino Boards Manager et plusieurs index publics de fabricants courants (ESP32, ESP8266, RP2040, STM32, Adafruit, Seeed et SparkFun). L'utilisateur peut ajouter les URL d'index supplémentaires déjà utilisées dans Arduino IDE via Préférences → URL de gestionnaire de cartes supplémentaires. Les index sont décrits par fabricant ; une liste universelle de tous les modèles tiers n'existe pas, car chaque fabricant publie son propre index.

Elunea prépare un ZIP contenant le sketch `EluneaUniversalRobot.ino` et un guide. Extraire le ZIP puis ouvrir le fichier .ino avec Arduino IDE. Dans Arduino IDE, choisir la carte cible et le port, cliquer sur Vérifier, puis sur Téléverser. L'IDE existant effectue la compilation et le téléversement avec ses propres outils.

Le catalogue peut donc afficher une carte même si son cœur n'est pas encore présent dans l'installation Arduino IDE. Pour compiler, le cœur correspondant doit toutefois déjà être disponible dans l'IDE. Elunea ne l'installe pas automatiquement et ne modifie pas les préférences locales. Le FQBN exact est résolu par Arduino IDE lorsque l'utilisateur choisit la carte et les options de menu.

Le navigateur ne peut pas ouvrir ou piloter directement une application de bureau sans composant local. L'utilisateur ouvre donc le sketch exporté dans Arduino IDE ; aucune exécution automatique cachée n'est tentée. Le panneau historique de pont Arduino CLI est masqué dans l'interface V32 et n'est plus requis.

## Schéma électrique IA et vérification des broches — V28

Dans « Robotique & appareils », l'encart « Conception assistée par IA » envoie la description au Chat multi-IA. La réponse doit fournir un bloc de données elunea-robot-plan avec :
- une carte cible, des composants identifiés par id et leurs broches ;
- une liste de connexions explicites avec source, destination, signal et couleur de fil ;
- les avertissements de tension, polarité, résistances, drivers et alimentation ;
- des actions proposées, éventuellement accompagnées d'un objet command structuré.

Le schéma ne dessine que les liaisons dont les deux extrémités correspondent à des composants ou aux broches de la carte. Une liaison manquante ou inconnue est signalée au lieu d'être inventée. Le texte du plan n'est pas une preuve de câblage réel.

Le firmware universel V28 annonce digitalPins, pwmPins et analogPins à partir des fonctions/constantes du core actif. Après connexion USB/BLE, l'application compare les broches du plan à ces capacités. Pour activer cette vérification, téléverse le firmware V28, puis déconnecte et reconnecte la carte. Un firmware ancien qui ne fournit pas ces listes permet encore le diagnostic manuel, mais les actions IA restent bloquées.

## Compilation et téléversement dans Arduino IDE

Dans le parcours V32, Elunea exporte un sketch prêt à ouvrir ; elle ne lance plus de compilation via le pont local. La vérification et le téléversement sont effectués depuis Arduino IDE, avec la carte et le port sélectionnés dans l'IDE. Cela permet d'utiliser la configuration et les outils déjà installés par l'utilisateur sans ajouter Python ni Arduino CLI.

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

Le firmware exporté par défaut utilise USB/UART et n'ajoute aucune bibliothèque. Pour activer le BLE, choisir manuellement le macro ELUNEA_ENABLE_BLE_NUS dans le sketch et s'assurer que la bibliothèque NimBLE-Arduino 2.x est déjà disponible dans Arduino IDE. Elunea ne télécharge ni n'installe cette bibliothèque.

Pour les cartes Arduino prises en charge par la bibliothèque officielle ArduinoBLE (par exemple Nano 33 BLE, Nano 33 IoT, MKR WiFi 1010, Uno WiFi Rev2, Nicla Sense ME et UNO R4 WiFi), activer manuellement ELUNEA_ENABLE_ARDUINO_BLE_NUS et vérifier que la bibliothèque ArduinoBLE est déjà disponible dans Arduino IDE. Elunea ne l'installe pas automatiquement. Le Nano RP2040 Connect est également couvert par les compilations ArduinoBLE. La bibliothèque ArduinoBLE liste aussi Nano 33 BLE, Nano 33 IoT, MKR WiFi 1010, UNO WiFi Rev2, UNO R4 WiFi, GIGA R1 et Portenta H7 ; la disponibilité dépend du core et de la version de bibliothèque installés. Les deux options BLE natives (NimBLE et ArduinoBLE) sont mutuellement exclusives dans ce sketch.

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
