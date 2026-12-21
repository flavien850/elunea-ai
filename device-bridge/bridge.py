#!/usr/bin/env python3
"""Optional local Arduino CLI bridge. Listens only on loopback; never expose publicly."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, os, re, secrets, shutil, subprocess, tempfile
from pathlib import Path
HOST, PORT = "127.0.0.1", 8765
ORIGIN = os.environ.get("ELUNEA_ALLOWED_ORIGIN", "").rstrip("/")
TOKEN = os.environ.get("ELUNEA_BRIDGE_TOKEN") or secrets.token_urlsafe(32)
ALLOWED = {"arduino:avr:uno","arduino:avr:mega","arduino:avr:nano","arduino:avr:nano:cpu=atmega328old","esp32:esp32:esp32","esp32:esp32:esp32s3","esp32:esp32:esp32c3","esp32:esp32:esp32cam"}
class Handler(BaseHTTPRequestHandler):
 def send_json(self, code, payload):
  raw=json.dumps(payload).encode()
  self.send_response(code); self.send_header("Content-Type","application/json"); self.send_header("Content-Length",str(len(raw)))
  origin=self.headers.get("Origin","")
  if origin and ORIGIN and origin.rstrip("/") == ORIGIN:
   self.send_header("Access-Control-Allow-Origin",ORIGIN); self.send_header("Vary","Origin"); self.send_header("Access-Control-Allow-Methods","GET,POST,OPTIONS"); self.send_header("Access-Control-Allow-Headers","Content-Type,Authorization")
  self.end_headers(); self.wfile.write(raw)
 def valid_origin(self):
  origin=self.headers.get("Origin","")
  return not origin or (ORIGIN and origin.rstrip("/") == ORIGIN)
 def authorized(self):
  import hmac
  return hmac.compare_digest(self.headers.get("Authorization",""),"Bearer "+TOKEN)
 def do_OPTIONS(self):
  if not self.valid_origin(): return self.send_json(403,{"error":"Origine refusée."})
  self.send_json(204,{})
 def do_GET(self):
  if self.path=="/api/health": return self.send_json(200,{"ok":True})
  if not self.valid_origin() or not self.authorized(): return self.send_json(403,{"error":"Origine ou jeton refusé."})
  if self.path!="/api/ports": return self.send_json(404,{"error":"Route inconnue."})
  cli=shutil.which("arduino-cli")
  if not cli: return self.send_json(503,{"error":"arduino-cli non installé."})
  r=subprocess.run([cli,"board","list","--format","json"],capture_output=True,text=True,timeout=20)
  self.send_json(200 if r.returncode==0 else 500,{"output":r.stdout[-7000:],"error":r.stderr[-2000:]})
 def do_POST(self):
  if self.path!="/api/upload": return self.send_json(404,{"error":"Route inconnue."})
  if not self.valid_origin() or not self.authorized(): return self.send_json(403,{"error":"Origine ou jeton refusé."})
  try:
   length=int(self.headers.get("Content-Length","0"))
   if length<1 or length>300000: return self.send_json(413,{"error":"Sketch trop volumineux."})
   body=json.loads(self.rfile.read(length)); fqbn=str(body.get("fqbn","")); port=str(body.get("port","")); sketch=str(body.get("sketch",""))
   if fqbn not in ALLOWED: return self.send_json(400,{"error":"FQBN non autorisé."})
   if not re.fullmatch(r"[A-Za-z0-9_./:-]{2,100}",port): return self.send_json(400,{"error":"Port invalide."})
   if not sketch.strip() or len(sketch)>250000: return self.send_json(400,{"error":"Sketch vide ou trop grand."})
   cli=shutil.which("arduino-cli")
   if not cli: return self.send_json(503,{"error":"Installer Arduino CLI."})
   name=re.sub(r"[^A-Za-z0-9_]","_",Path(str(body.get("filename","sketch.ino"))).stem)[:40] or "EluneaSketch"
   with tempfile.TemporaryDirectory(prefix="elunea-") as tmp:
    folder=Path(tmp)/name;folder.mkdir();(folder/(name+".ino")).write_text(sketch,encoding="utf-8")
    compile=subprocess.run([cli,"compile","--fqbn",fqbn,str(folder)],capture_output=True,text=True,timeout=180)
    output=(compile.stdout+"\n"+compile.stderr)[-9000:]
    if compile.returncode: return self.send_json(422,{"error":"Compilation échouée.","output":output})
    upload=subprocess.run([cli,"upload","-p",port,"--fqbn",fqbn,str(folder)],capture_output=True,text=True,timeout=180)
    output=(output+"\n"+upload.stdout+"\n"+upload.stderr)[-12000:]
    self.send_json(200 if upload.returncode==0 else 422,{"ok":upload.returncode==0,"output":output})
  except subprocess.TimeoutExpired: self.send_json(504,{"error":"Délai dépassé."})
  except Exception as exc: self.send_json(500,{"error":str(exc)})
 def log_message(self,fmt,*args): print("[Elunea Bridge]",fmt%args)
if __name__=="__main__":
 print("Elunea bridge: http://127.0.0.1:8765")
 print("Définir ELUNEA_ALLOWED_ORIGIN avant lancement (origine HTTPS exacte).")
 print("Jeton local privé:",TOKEN)
 ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
