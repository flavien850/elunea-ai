#include <Arduino.h>
#include <Servo.h>
// Elunea V14 serial protocol @115200 baud.
// Motor outputs must connect to a suitable driver, never directly to a GPIO.
// STEP/DIR is bounded to 400 steps. Add a physical emergency power cut-off.
static const int MAX_MOTORS=4;
Servo servo; int servoPin=-1; String line;
int pwmPins[MAX_MOTORS],dirPins[MAX_MOTORS]; unsigned long stopAt[MAX_MOTORS]={0,0,0,0}; int motorCount=0;
bool digitalSafe(int p){
#if defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
 return p>=2&&p<=13;
#elif defined(ARDUINO_AVR_MEGA2560)
 return p>=2&&p<=53;
#else
 return false;
#endif
}
bool pwmSafe(int p){
#if defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
 return p==3||p==5||p==6||p==9||p==10||p==11;
#elif defined(ARDUINO_AVR_MEGA2560)
 return p==2||p==3||p==4||p==5||p==6||p==7||p==8||p==9||p==10||p==11||p==12||p==13||p==44||p==45||p==46;
#else
 return digitalSafe(p);
#endif
}
bool analogSafe(int p){
#if defined(ARDUINO_AVR_UNO) || defined(ARDUINO_AVR_NANO)
 return p>=14&&p<=19;
#elif defined(ARDUINO_AVR_MEGA2560)
 return p>=54&&p<=69;
#else
 return false;
#endif
}
void reply(const char *type,bool ok,String detail=""){Serial.print("{\"type\":\"");Serial.print(type);Serial.print("\",\"ok\":");Serial.print(ok?"true":"false");if(detail.length()){Serial.print(",\"detail\":\"");Serial.print(detail);Serial.print("\"");}Serial.println("}");}
void stopAll(){for(int i=0;i<motorCount;i++){analogWrite(pwmPins[i],0);digitalWrite(dirPins[i],LOW);stopAt[i]=0;}if(servo.attached())servo.detach();}
void handle(String s){
 s.trim();if(s=="PING"){reply("ready",true,"elunea-v14");return;}if(s=="STOP"){stopAll();reply("stop",true);return;}
 int p=0,v=0,a=0,b=0,c=0,d=0;
 if(sscanf(s.c_str(),"PIN:%d:%d",&p,&v)==2){if(!digitalSafe(p)||(v!=0&&v!=1)){reply("error",false,"pin_value");return;}pinMode(p,OUTPUT);digitalWrite(p,v?HIGH:LOW);reply("pin",true);return;}
 if(sscanf(s.c_str(),"PWM:%d:%d",&p,&v)==2){if(!pwmSafe(p)||v<0||v>255){reply("error",false,"pwm_value");return;}pinMode(p,OUTPUT);analogWrite(p,v);reply("pwm",true);return;}
 if(sscanf(s.c_str(),"SERVO:%d:%d",&p,&v)==2){if(!digitalSafe(p)||v<0||v>180){reply("error",false,"servo_value");return;}if(servo.attached()&&servoPin!=p)servo.detach();if(!servo.attached()){servo.attach(p);servoPin=p;}servo.write(v);reply("servo",true);return;}
 if(sscanf(s.c_str(),"READ:%d",&p)==1&&s.startsWith("READ:")){if(!digitalSafe(p)){reply("error",false,"read_pin");return;}pinMode(p,INPUT);reply("sensor",true,String(digitalRead(p)));return;}
 if(sscanf(s.c_str(),"ADC:%d",&p)==1&&s.startsWith("ADC:")){if(!analogSafe(p)){reply("error",false,"adc_pin");return;}reply("sensor",true,String(analogRead(p)));return;}
 if(sscanf(s.c_str(),"STEPPER:%d:%d:%d:%d:%d",&a,&b,&c,&d,&v)==5){if(!digitalSafe(a)||!digitalSafe(b)||a==b||c<1||c>400||(d!=-1&&d!=1)||v<800||v>3000){reply("error",false,"stepper_range");return;}pinMode(a,OUTPUT);pinMode(b,OUTPUT);digitalWrite(a,LOW);digitalWrite(b,d>0?HIGH:LOW);for(int i=0;i<c;i++){digitalWrite(a,HIGH);delayMicroseconds(v);digitalWrite(a,LOW);delayMicroseconds(v);}reply("stepper",true,String(c));return;}
 if(sscanf(s.c_str(),"MOTOR:%d:%d:%d",&a,&b,&c)==3){if(!pwmSafe(a)||!digitalSafe(b)||a==b||c<-100||c>100){reply("error",false,"motor_range");return;}int idx=-1;for(int i=0;i<motorCount;i++)if(pwmPins[i]==a&&dirPins[i]==b)idx=i;if(idx<0){if(motorCount>=MAX_MOTORS){reply("error",false,"motor_limit");return;}idx=motorCount++;pwmPins[idx]=a;dirPins[idx]=b;}pinMode(a,OUTPUT);pinMode(b,OUTPUT);digitalWrite(b,c>=0?HIGH:LOW);analogWrite(a,map(abs(c),0,100,0,255));stopAt[idx]=c==0?0:millis()+3000;reply("motor",true,c==0?"stopped":"auto_stop_3s");return;}
 reply("error",false,"unknown_command");
}
void setup(){Serial.begin(115200);line.reserve(96);reply("ready",true,"elunea-v14");}
void loop(){for(int i=0;i<motorCount;i++){if(stopAt[i]&&(long)(millis()-stopAt[i])>=0){analogWrite(pwmPins[i],0);digitalWrite(dirPins[i],LOW);stopAt[i]=0;reply("auto_stop",true);}}while(Serial.available()){char ch=(char)Serial.read();if(ch=='\n'){handle(line);line="";}else if(ch!='\r'&&line.length()<90)line+=ch;}}
