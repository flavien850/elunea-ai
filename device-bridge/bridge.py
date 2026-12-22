#!/usr/bin/env python3
"""Optional local Arduino CLI bridge. Listens only on loopback; never expose publicly."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
import secrets
import shutil
import subprocess
import tempfile
from pathlib import Path

HOST, PORT = "127.0.0.1", 8765
ORIGIN = os.environ.get("ELUNEA_ALLOWED_ORIGIN", "").rstrip("/")
TOKEN = os.environ.get("ELUNEA_BRIDGE_TOKEN") or secrets.token_urlsafe(32)

# Common profiles. A board is usable only when its matching Arduino CLI core
# is installed locally. Add additional exact FQBNs with ELUNEA_EXTRA_FQBNS.
DEFAULT_FQBNS = {
    # AVR
    "arduino:avr:uno",
    "arduino:avr:mega",
    "arduino:avr:nano",
    "arduino:avr:nano:cpu=atmega328old",
    "arduino:avr:leonardo",
    "arduino:avr:micro",
    "arduino:avr:pro",
    # megaAVR
    "arduino:megaavr:uno2018",
    "arduino:megaavr:nona4809",
    # SAMD
    "arduino:samd:mkrwifi1010",
    "arduino:samd:mkrzero",
    "arduino:samd:mkr1000",
    "arduino:samd:nano_33_iot",
    "arduino:samd:arduino_zero_native",
    # SAM / Cortex-M3
    "arduino:sam:arduino_due_x",
    # Official Arduino mbed boards (BLE depends on board and library)
    "arduino:mbed:nano33ble",
    "arduino:mbed_nano:nanorp2040connect",
    "arduino:mbed_giga:giga",
    # Renesas UNO R4
    "arduino:renesas_uno:unor4wifi",
    "arduino:renesas_uno:unor4minima",
    # ESP32 family (Espressif Arduino core)
    "esp32:esp32:esp32",
    "esp32:esp32:esp32s2",
    "esp32:esp32:esp32s3",
    "esp32:esp32:esp32c3",
    "esp32:esp32:esp32c6",
    "esp32:esp32:esp32cam",
    "arduino:esp32:nano_nora",
    # Common third-party Arduino cores; install the relevant package first.
    "rp2040:rp2040:rpipico",
    "esp8266:esp8266:nodemcuv2",
    "esp8266:esp8266:generic",
    "Seeeduino:samd:seeed_XIAO_m0",
    "STM32:stm32:Nucleo_64",
}
FQBN_PATTERN = re.compile(r"[A-Za-z0-9._:=+-]{3,160}")
EXTRA_FQBNS = {
    item.strip()
    for item in os.environ.get("ELUNEA_EXTRA_FQBNS", "").split(",")
    if item.strip() and FQBN_PATTERN.fullmatch(item.strip())
}
ALLOWED = DEFAULT_FQBNS | EXTRA_FQBNS


class Handler(BaseHTTPRequestHandler):
    def send_json(self, code, payload):
        raw = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin", "")
        if origin and ORIGIN and origin.rstrip("/") == ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type,Authorization")
        self.end_headers()
        self.wfile.write(raw)

    def valid_origin(self):
        origin = self.headers.get("Origin", "")
        return not origin or (ORIGIN and origin.rstrip("/") == ORIGIN)

    def authorized(self):
        import hmac
        return hmac.compare_digest(
            self.headers.get("Authorization", ""),
            "Bearer " + TOKEN
        )

    def do_OPTIONS(self):
        if not self.valid_origin():
            return self.send_json(403, {"error": "Origine refusée."})
        self.send_json(204, {})

    def do_GET(self):
        if self.path == "/api/health":
            return self.send_json(200, {"ok": True})

        if not self.valid_origin() or not self.authorized():
            return self.send_json(403, {"error": "Origine ou jeton refusé."})

        if self.path == "/api/boards":
            return self.send_json(200, {
                "boards": sorted(ALLOWED),
                "extraProfilesConfigured": sorted(EXTRA_FQBNS),
                "note": "La présence d'un FQBN dans cette liste ne garantit pas que son core est installé."
            })

        if self.path != "/api/ports":
            return self.send_json(404, {"error": "Route inconnue."})

        cli = shutil.which("arduino-cli")
        if not cli:
            return self.send_json(503, {"error": "arduino-cli non installé."})
        try:
            result = subprocess.run(
                [cli, "board", "list", "--format", "json"],
                capture_output=True, text=True, timeout=20
            )
            self.send_json(200 if result.returncode == 0 else 500, {
                "output": result.stdout[-7000:],
                "error": result.stderr[-2000:]
            })
        except subprocess.TimeoutExpired:
            self.send_json(504, {"error": "Délai dépassé pendant la détection des ports."})

    def do_POST(self):
        if self.path != "/api/upload":
            return self.send_json(404, {"error": "Route inconnue."})
        if not self.valid_origin() or not self.authorized():
            return self.send_json(403, {"error": "Origine ou jeton refusé."})

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 300000:
                return self.send_json(413, {"error": "Sketch trop volumineux."})

            body = json.loads(self.rfile.read(length))
            fqbn = str(body.get("fqbn", ""))
            port = str(body.get("port", ""))
            sketch = str(body.get("sketch", ""))

            if fqbn not in ALLOWED:
                return self.send_json(400, {
                    "error": "FQBN non autorisé. Vérifie /api/boards ou ELUNEA_EXTRA_FQBNS."
                })
            if not re.fullmatch(r"[A-Za-z0-9_./:-]{2,100}", port):
                return self.send_json(400, {"error": "Port invalide."})
            if not sketch.strip() or len(sketch) > 250000:
                return self.send_json(400, {"error": "Sketch vide ou trop grand."})

            cli = shutil.which("arduino-cli")
            if not cli:
                return self.send_json(503, {"error": "Installer Arduino CLI."})

            filename = Path(str(body.get("filename", "sketch.ino"))).stem
            name = re.sub(r"[^A-Za-z0-9_]", "_", filename)[:40] or "EluneaSketch"

            with tempfile.TemporaryDirectory(prefix="elunea-") as tmp:
                folder = Path(tmp) / name
                folder.mkdir()
                (folder / (name + ".ino")).write_text(sketch, encoding="utf-8")

                compile_result = subprocess.run(
                    [cli, "compile", "--fqbn", fqbn, str(folder)],
                    capture_output=True, text=True, timeout=180
                )
                output = (compile_result.stdout + "\n" + compile_result.stderr)[-9000:]
                if compile_result.returncode:
                    return self.send_json(422, {
                        "error": "Compilation échouée. Vérifie que le core et les bibliothèques sont installés.",
                        "output": output
                    })

                upload_result = subprocess.run(
                    [cli, "upload", "-p", port, "--fqbn", fqbn, str(folder)],
                    capture_output=True, text=True, timeout=180
                )
                output = (
                    output + "\n" + upload_result.stdout + "\n" + upload_result.stderr
                )[-12000:]
                self.send_json(200 if upload_result.returncode == 0 else 422, {
                    "ok": upload_result.returncode == 0,
                    "output": output
                })

        except subprocess.TimeoutExpired:
            self.send_json(504, {"error": "Délai dépassé."})
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "JSON invalide."})
        except Exception as exc:
            self.send_json(500, {"error": str(exc)})

    def log_message(self, fmt, *args):
        print("[Elunea Bridge]", fmt % args)


if __name__ == "__main__":
    print("Elunea bridge: http://127.0.0.1:8765")
    print("Définir ELUNEA_ALLOWED_ORIGIN avant lancement (origine HTTPS exacte).")
    print("Profils supplémentaires : ELUNEA_EXTRA_FQBNS=vendor:arch:board,...")
    print("Jeton local privé:", TOKEN)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
