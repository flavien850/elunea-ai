# Guide robotique Arduino / ESP32

## Arduino Uno, Mega et Nano

Le sketch firmware/arduino_serial_bridge/arduino_serial_bridge.ino reçoit les lignes série à 115200 bauds.

Commandes prises en charge :
- PING
- PIN:broche:0-ou-1
- PWM:broche:0-à-255
- SERVO:broche:0-à-180
- MOTOR:brochePWM:brocheDirection:-100-à-100
- STEPPER:brocheSTEP:brocheDIR:1-à-400:direction-1-ou-1:délai-800-à-3000
- READ:broche-numérique
- ADC:alias-analogique
- STOP

Sur Uno/Nano, les alias analogiques ADC 14 à 19 correspondent à A0 à A5. D0/D1 sont réservées à la liaison série. Vérifier les capacités PWM propres à chaque carte.

STEP/DIR réalise une courte boucle bloquante ; il n'y a pas d'accélération, de fin de course ou de retour de position. Le STOP logiciel peut ne pas interrompre un mouvement pas-à-pas déjà en cours.

## Pont local

Le navigateur n'exécute pas Arduino CLI. Le pont Python optionnel écoute uniquement sur 127.0.0.1:8765, demande un jeton bearer local et n'autorise qu'une origine Web configurée. Ne le lie jamais à 0.0.0.0 et ne le publie jamais sur Internet.

## ESP32 Wi-Fi

Le sketch firmware/esp32_wifi_agent/esp32_wifi_agent.ino interroge la passerelle Elunea via HTTPS et le jeton unique de la carte. Il reçoit des commandes GPIO/PWM/servo/STEP/DIR validées par le serveur. Les bibliothèques ArduinoJson 7 et ESP32Servo sont nécessaires.

Copier elunea_secrets.example.h vers elunea_secrets.h et remplacer localement les valeurs. Ne jamais committer le fichier secret.

## ESP32-CAM AI Thinker

Le sketch de l'ESP32-CAM expose /capture sur le réseau local et /push pour envoyer une photo à l'Edge Function Elunea. Garder le serveur de capture sur un réseau de confiance ; il n'est pas conçu pour être exposé directement à Internet. Les photos envoyées sont stockées dans un bucket Supabase privé.

## Sécurité électrique

- Ne jamais alimenter un moteur depuis un GPIO.
- Utiliser un driver moteur dimensionné correctement et une alimentation séparée.
- Régler le courant limite du driver pas-à-pas.
- Tester sans charge et avec une zone de mouvement libre.
- Installer un arrêt d'urgence matériel indépendant.
- Vérifier le brochage de la carte exacte : toutes les broches ne sont pas disponibles sur toutes les variantes.
