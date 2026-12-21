#include "elunea_secrets.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
// Install ArduinoJson 7 and ESP32Servo. First flash over USB.
// Wi-Fi agent polls the Elunea device queue. Do not expose OTA or HTTP services publicly.
const char *gateway="/functions/v1/elunea-device-gateway";
Servo servo; int servoPin=-1; unsigned long lastPoll=0;
bool safePin(int p){return p>=4&&p<=27&&p!=6&&p!=7&&p!=8&&p!=9&&p!=10&&p!=11;}
String endpoint(){return String(ELUNEA_SUPABASE_URL)+gateway;}
bool postJson(JsonDocument &doc,String &out){HTTPClient h;if(!h.begin(endpoint()))return false;h.useBuiltinCACertBundle();h.addHeader("Content-Type","application/json");h.addHeader("apikey",ELUNEA_SUPABASE_ANON_KEY);h.addHeader("x-elunea-device-token",ELUNEA_DEVICE_TOKEN);String body;serializeJson(doc,body);int code=h.POST(body);out=h.getString();h.end();return code>=200&&code<300;}
bool runCommand(JsonObject cmd,String &detail){
 const char *type=cmd["type"]|"";
 if(!strcmp(type,"stop")){if(servo.attached())servo.detach();detail="STOP reçu";return true;}
 if(!strcmp(type,"pin_write")){int p=cmd["pin"]|-1,v=cmd["value"]|-1;if(!safePin(p)||(v!=0&&v!=1))return false;pinMode(p,OUTPUT);digitalWrite(p,v?HIGH:LOW);detail="PIN appliqué";return true;}
 if(!strcmp(type,"pwm_write")){int p=cmd["pin"]|-1,v=cmd["value"]|-1;if(!safePin(p)||v<0||v>255)return false;pinMode(p,OUTPUT);analogWrite(p,v);detail="PWM appliqué";return true;}
 if(!strcmp(type,"servo_write")){int p=cmd["pin"]|-1,a=cmd["angle"]|-1;if(!safePin(p)||a<0||a>180)return false;if(servo.attached()&&servoPin!=p)servo.detach();if(!servo.attached()){servo.attach(p);servoPin=p;}servo.write(a);detail="Servo positionné";return true;}
 if(!strcmp(type,"stepper")){int s=cmd["stepPin"]|-1,d=cmd["dirPin"]|-1,n=cmd["steps"]|0,dir=cmd["direction"]|0,delayUs=cmd["delayUs"]|0;if(!safePin(s)||!safePin(d)||s==d||n<1||n>400||(dir!=-1&&dir!=1)||delayUs<800||delayUs>3000)return false;pinMode(s,OUTPUT);pinMode(d,OUTPUT);digitalWrite(d,dir>0?HIGH:LOW);for(int i=0;i<n;i++){digitalWrite(s,HIGH);delayMicroseconds(delayUs);digitalWrite(s,LOW);delayMicroseconds(delayUs);}detail="STEP/DIR exécuté";return true;}
 return false;
}
void ack(const char *id,bool ok,const String &detail){StaticJsonDocument<512>d;d["action"]="ack";d["commandId"]=id;d["status"]=ok?"executed":"failed";d["result"]["message"]=detail;String out;postJson(d,out);}
void poll(){StaticJsonDocument<128>req;req["action"]="poll";String raw;if(!postJson(req,raw))return;DynamicJsonDocument doc(8192);if(deserializeJson(doc,raw))return;for(JsonObject item:doc["commands"].as<JsonArray>()){const char *id=item["id"]|"";String detail;bool ok=runCommand(item["command"].as<JsonObject>(),detail);ack(id,ok,detail);}}
void setup(){Serial.begin(115200);WiFi.mode(WIFI_STA);WiFi.begin(ELUNEA_WIFI_SSID,ELUNEA_WIFI_PASSWORD);while(WiFi.status()!=WL_CONNECTED)delay(500);Serial.print("Elunea ESP32 online: ");Serial.println(WiFi.localIP());}
void loop(){if(WiFi.status()!=WL_CONNECTED){WiFi.reconnect();delay(1000);return;}if(millis()-lastPoll>4000){lastPoll=millis();poll();}}
