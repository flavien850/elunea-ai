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

# No model allowlist: Arduino CLI is the source of truth. A board is usable
# when its core is installed and Arduino CLI can resolve its exact FQBN.
FQBN_PATTERN = re.compile(r"[A-Za-z0-9._:=+,-]{3,160}")
ALLOWED_BLE_LIBRARIES = {"NimBLE-Arduino", "ArduinoBLE"}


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
            self.send_header("Access-Control-Allow-Private-Network", "true")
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
        origin = self.headers.get("Origin", "")
        self.send_response(204)
        if origin and ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type,Authorization")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/health":
            return self.send_json(200, {"ok": True})

        if not self.valid_origin() or not self.authorized():
            return self.send_json(403, {"error": "Origine ou jeton refusé."})

        if self.path == "/api/boards":
            cli = shutil.which("arduino-cli")
            if not cli:
                return self.send_json(503, {"error": "arduino-cli non installé."})
            try:
                result = subprocess.run(
                    [cli, "board", "listall", "--json"],
                    capture_output=True, text=True, timeout=30
                )
                if result.returncode:
                    return self.send_json(500, {
                        "error": "Arduino CLI n’a pas pu lister les cartes.",
                        "output": (result.stdout + "\\n" + result.stderr)[-6000:]
                    })
                try:
                    data = json.loads(result.stdout)
                except json.JSONDecodeError:
                    return self.send_json(502, {
                        "error": "Arduino CLI n’a pas renvoyé un JSON valide pour les cartes.",
                        "output": result.stdout[-6000:]
                    })
                boards = data.get("boards", []) if isinstance(data, dict) else []
                return self.send_json(200, {
                    "output": result.stdout[-200000:],
                    "error": result.stderr[-4000:],
                    "boards": boards if isinstance(boards, list) else [],
                    "source": "arduino-cli-installed-cores",
                    "note": "Cartes découvertes depuis les plateformes Arduino CLI installées ; le core correspondant doit être installé pour compiler."
                })
            except subprocess.TimeoutExpired:
                return self.send_json(504, {"error": "Délai dépassé pendant l'énumération des cartes."})

        if self.path != "/api/ports":
            return self.send_json(404, {"error": "Route inconnue."})

        cli = shutil.which("arduino-cli")
        if not cli:
            return self.send_json(503, {"error": "arduino-cli non installé."})
        try:
            result = subprocess.run(
                [cli, "board", "list", "--discovery-timeout", "10s", "--json"],
                capture_output=True, text=True, timeout=20
            )
            if result.returncode:
                return self.send_json(500, {
                    "error": "Arduino CLI n’a pas pu détecter les ports.",
                    "output": (result.stdout + "\\n" + result.stderr)[-6000:]
                })
            try:
                ports = json.loads(result.stdout)
            except json.JSONDecodeError:
                return self.send_json(502, {
                    "error": "Arduino CLI n’a pas renvoyé un JSON valide pour les ports.",
                    "output": result.stdout[-6000:]
                })
            return self.send_json(200, {
                "output": result.stdout[-7000:],
                "error": result.stderr[-2000:],
                "ports": ports
            })
        except subprocess.TimeoutExpired:
            self.send_json(504, {"error": "Délai dépassé pendant la détection des ports."})

    def do_POST(self):
        if self.path not in ("/api/compile", "/api/upload"):
            return self.send_json(404, {"error": "Route inconnue."})
        if not self.valid_origin() or not self.authorized():
            return self.send_json(403, {"error": "Origine ou jeton refusé."})

        upload_requested = self.path == "/api/upload"
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 300000:
                return self.send_json(413, {"error": "Sketch trop volumineux."})

            body = json.loads(self.rfile.read(length))
            fqbn = str(body.get("fqbn", ""))
            port = str(body.get("port", ""))
            sketch = str(body.get("sketch", ""))
            libraries = body.get("libraries", [])
            if (not isinstance(libraries, list) or len(libraries) > 2 or
                    any(item not in ALLOWED_BLE_LIBRARIES for item in libraries)):
                return self.send_json(400, {
                    "error": "Bibliothèque facultative non autorisée. Choisis NimBLE-Arduino ou ArduinoBLE depuis l’interface."
                })

            if not FQBN_PATTERN.fullmatch(fqbn):
                return self.send_json(400, {"error": "Identifiant FQBN invalide."})
            if upload_requested and not re.fullmatch(r"[A-Za-z0-9_./:-]{2,100}", port):
                return self.send_json(400, {"error": "Port invalide."})
            if not sketch.strip() or len(sketch) > 250000:
                return self.send_json(400, {"error": "Sketch vide ou trop grand."})

            cli = shutil.which("arduino-cli")
            if not cli:
                return self.send_json(503, {"error": "Installer Arduino CLI."})

            filename = Path(str(body.get("filename", "sketch.ino"))).stem
            name = re.sub(r"[^A-Za-z0-9_]", "_", filename)[:40] or "EluneaSketch"

            # Ask Arduino CLI to resolve the FQBN; no fixed board allowlist.
            details = subprocess.run(
                [cli, "board", "details", "--fqbn", fqbn],
                capture_output=True, text=True, timeout=30
            )
            if details.returncode:
                return self.send_json(422, {
                    "error": "Carte inconnue ou core non installé. Installe le core de cette carte dans Arduino CLI.",
                    "output": (details.stdout + "\n" + details.stderr)[-6000:]
                })

            library_output = ""
            for library in libraries:
                install_result = subprocess.run(
                    [cli, "lib", "install", library],
                    capture_output=True, text=True, timeout=180
                )
                library_output += (install_result.stdout + "\n" + install_result.stderr)
                if install_result.returncode:
                    return self.send_json(422, {
                        "error": "Impossible d’installer la bibliothèque facultative " + library + ".",
                        "output": library_output[-6000:]
                    })

            with tempfile.TemporaryDirectory(prefix="elunea-") as tmp:
                folder = Path(tmp) / name
                folder.mkdir()
                build_dir = Path(tmp) / "compiled"
                build_dir.mkdir()
                (folder / (name + ".ino")).write_text(sketch, encoding="utf-8")

                compile_result = subprocess.run(
                    [cli, "compile", "--fqbn", fqbn, "--output-dir", str(build_dir), str(folder)],
                    capture_output=True, text=True, timeout=600
                )
                output = (library_output + "\n" + compile_result.stdout + "\n" + compile_result.stderr)[-9000:]
                if compile_result.returncode:
                    return self.send_json(422, {
                        "error": "Compilation échouée. Vérifie que le core et les bibliothèques sont installés.",
                        "output": output
                    })

                if not upload_requested:
                    self.send_json(200, {
                        "ok": True,
                        "compiled": True,
                        "fqbn": fqbn,
                        "output": output
                    })
                    return

                upload_result = subprocess.run(
                    [cli, "upload", "-p", port, "--fqbn", fqbn, "--input-dir", str(build_dir)],
                    capture_output=True, text=True, timeout=240
                )
                output = (
                    output + "\n" + upload_result.stdout + "\n" + upload_result.stderr
                )[-12000:]
                self.send_json(200 if upload_result.returncode == 0 else 422, {
                    "ok": upload_result.returncode == 0,
                    "compiled": compile_result.returncode == 0,
                    "uploaded": upload_result.returncode == 0,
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
    print("Cartes : découverte dynamique depuis les cores et index Arduino CLI installés.")
    print("Jeton local privé:", TOKEN)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
