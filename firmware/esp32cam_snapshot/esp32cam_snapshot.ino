#include "esp_camera.h"
#include "elunea_secrets.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>
// AI Thinker ESP32-CAM. Keep the local capture endpoint on a trusted LAN.
WebServer server(80);
#define PWDN_GPIO_NUM 32
#define RESET_GPIO_NUM -1
#define XCLK_GPIO_NUM 0
#define SIOD_GPIO_NUM 26
#define SIOC_GPIO_NUM 27
#define Y9_GPIO_NUM 35
#define Y8_GPIO_NUM 34
#define Y7_GPIO_NUM 39
#define Y6_GPIO_NUM 36
#define Y5_GPIO_NUM 21
#define Y4_GPIO_NUM 19
#define Y3_GPIO_NUM 18
#define Y2_GPIO_NUM 5
#define VSYNC_GPIO_NUM 25
#define HREF_GPIO_NUM 23
#define PCLK_GPIO_NUM 22
void capture(){
 camera_fb_t *fb=esp_camera_fb_get();if(!fb){server.send(503,"text/plain","Camera capture failed");return;}
 server.sendHeader("Access-Control-Allow-Origin","*");server.sendHeader("Cache-Control","no-store");server.setContentLength(fb->len);server.send(200,"image/jpeg","");
 WiFiClient client=server.client();client.write(fb->buf,fb->len);esp_camera_fb_return(fb);
}
void push(){
 camera_fb_t *fb=esp_camera_fb_get();if(!fb){server.send(503,"text/plain","Capture failed");return;}
 HTTPClient http;String url=String(ELUNEA_SUPABASE_URL)+"/functions/v1/elunea-device-gateway";
 if(!http.begin(url)){esp_camera_fb_return(fb);server.send(502,"text/plain","HTTPS unavailable");return;}
 http.useBuiltinCACertBundle();http.addHeader("apikey",ELUNEA_SUPABASE_ANON_KEY);http.addHeader("x-elunea-device-token",ELUNEA_DEVICE_TOKEN);http.addHeader("x-elunea-action","camera_upload");http.addHeader("Content-Type","image/jpeg");
 int status=http.POST(fb->buf,fb->len);String result=http.getString();http.end();esp_camera_fb_return(fb);
 server.send(status>=200&&status<300?200:502,"text/plain",status>=200&&status<300?"Photo envoyée.":result);
}
void setup(){
 Serial.begin(115200);camera_config_t c;
 c.ledc_channel=LEDC_CHANNEL_0;c.ledc_timer=LEDC_TIMER_0;
 c.pin_d0=Y2_GPIO_NUM;c.pin_d1=Y3_GPIO_NUM;c.pin_d2=Y4_GPIO_NUM;c.pin_d3=Y5_GPIO_NUM;c.pin_d4=Y6_GPIO_NUM;c.pin_d5=Y7_GPIO_NUM;c.pin_d6=Y8_GPIO_NUM;c.pin_d7=Y9_GPIO_NUM;
 c.pin_xclk=XCLK_GPIO_NUM;c.pin_pclk=PCLK_GPIO_NUM;c.pin_vsync=VSYNC_GPIO_NUM;c.pin_href=HREF_GPIO_NUM;c.pin_sccb_sda=SIOD_GPIO_NUM;c.pin_sccb_scl=SIOC_GPIO_NUM;c.pin_pwdn=PWDN_GPIO_NUM;c.pin_reset=RESET_GPIO_NUM;
 c.xclk_freq_hz=20000000;c.pixel_format=PIXFORMAT_JPEG;c.frame_size=FRAMESIZE_VGA;c.jpeg_quality=12;c.fb_count=1;
 if(esp_camera_init(&c)!=ESP_OK){Serial.println("Camera init failed");return;}
 WiFi.begin(ELUNEA_WIFI_SSID,ELUNEA_WIFI_PASSWORD);while(WiFi.status()!=WL_CONNECTED)delay(500);
 server.on("/capture",HTTP_GET,capture);server.on("/push",HTTP_GET,push);server.begin();
 Serial.print("ESP32-CAM IP: ");Serial.println(WiFi.localIP());
}
void loop(){server.handleClient();}
