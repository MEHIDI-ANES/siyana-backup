"""
Siyana IoT Receiver — PC-side bridge between ESP32 and Siyana server.

Flow:
  1. ESP32 sends JSON { "temperature": 27.5, "rpm": 14 } via serial / UDP / HTTP every 2 s.
  2. This script forwards the payload to POST /iot/data on the Siyana server.
  3. This script polls GET /iot/command/{DEVICE_ID} every 2 s and exposes the
     latest command via GET /command so the ESP32 can poll it.

Configuration — edit the section below or use environment variables:
  DEVICE_ID        Unique ID for this ESP32 (e.g. "ESP32_CORAZZA_FF220")
  MACHINE_NAME     Human-readable machine name shown in the dashboard
  SIYANA_URL       Base URL of the Siyana backend, no trailing slash
  ESP32_PORT       Serial port the ESP32 is connected to (if using serial mode)
  RECEIVER_PORT    Port this HTTP server listens on (ESP32 polls it)
"""

import json
import os
import threading
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer

import requests
import serial  # pip install pyserial

# ── Configuration ────────────────────────────────────────────────────────────
DEVICE_ID = os.getenv("DEVICE_ID", "ESP32_MACHINE_1")
MACHINE_NAME = os.getenv("MACHINE_NAME", "Machine 1 — Corazza FF220")
SIYANA_URL = os.getenv("SIYANA_URL", "http://localhost:8080")
ESP32_PORT = os.getenv("ESP32_PORT", "/dev/ttyUSB0")
ESP32_BAUD = int(os.getenv("ESP32_BAUD", "115200"))
RECEIVER_PORT = int(os.getenv("RECEIVER_PORT", "5000"))
POLL_INTERVAL = float(os.getenv("POLL_INTERVAL", "2.0"))
# ─────────────────────────────────────────────────────────────────────────────

_current_command: str = "NONE"
_command_lock = threading.Lock()


def forward_to_siyana(temperature: float, rpm: float) -> None:
    payload = {
        "deviceId": DEVICE_ID,
        "machineName": MACHINE_NAME,
        "temperature": temperature,
        "rpm": rpm,
    }
    try:
        resp = requests.post(
            f"{SIYANA_URL}/iot/data",
            json=payload,
            timeout=5,
        )
        resp.raise_for_status()
        print(f"[{datetime.now():%H:%M:%S}] → Siyana OK  temp={temperature}°C  rpm={rpm}")
    except requests.RequestException as exc:
        print(f"[{datetime.now():%H:%M:%S}] ✗ Siyana error: {exc}")


def poll_command_from_siyana() -> None:
    global _current_command
    try:
        resp = requests.get(
            f"{SIYANA_URL}/iot/command/{DEVICE_ID}",
            timeout=5,
        )
        resp.raise_for_status()
        cmd = resp.json().get("command", "NONE")
        with _command_lock:
            if cmd != "NONE":
                _current_command = cmd
                print(f"[{datetime.now():%H:%M:%S}] ← Command from server: {cmd}")
    except requests.RequestException as exc:
        print(f"[{datetime.now():%H:%M:%S}] ✗ Command poll error: {exc}")


# ── Tiny HTTP server so ESP32 can poll for commands ──────────────────────────

class CommandHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/command":
            with _command_lock:
                body = json.dumps({"command": _current_command}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_error(404)

    def log_message(self, *args):  # silence access log
        pass


def run_http_server():
    server = HTTPServer(("0.0.0.0", RECEIVER_PORT), CommandHandler)
    print(f"[receiver] HTTP server listening on :{RECEIVER_PORT}/command")
    server.serve_forever()


# ── Serial reader ─────────────────────────────────────────────────────────────

def read_serial_loop():
    while True:
        try:
            print(f"[receiver] Opening serial port {ESP32_PORT} @ {ESP32_BAUD} baud")
            with serial.Serial(ESP32_PORT, ESP32_BAUD, timeout=3) as ser:
                while True:
                    line = ser.readline().decode("utf-8", errors="ignore").strip()
                    if not line:
                        continue
                    try:
                        data = json.loads(line)
                        temperature = float(data.get("temperature", 0))
                        rpm = float(data.get("rpm", 0))
                        forward_to_siyana(temperature, rpm)
                    except (json.JSONDecodeError, ValueError):
                        print(f"[receiver] Non-JSON line: {line!r}")
        except serial.SerialException as exc:
            print(f"[receiver] Serial error: {exc} — retrying in 5 s")
            time.sleep(5)


# ── Command poll loop ─────────────────────────────────────────────────────────

def command_poll_loop():
    while True:
        poll_command_from_siyana()
        time.sleep(POLL_INTERVAL)


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print(f"[receiver] Starting  device={DEVICE_ID}  machine={MACHINE_NAME}")
    print(f"[receiver] Siyana server: {SIYANA_URL}")

    threading.Thread(target=run_http_server, daemon=True).start()
    threading.Thread(target=command_poll_loop, daemon=True).start()

    # Main thread reads serial (blocks)
    read_serial_loop()
