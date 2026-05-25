/*
 * Siyana CMMS — ESP32 IoT Firmware
 *
 * Behaviour:
 *  - Reads temperature (DS18B20 or analog) and RPM (hall-effect sensor)
 *  - Sends JSON { "temperature": X, "rpm": Y } over Serial every 2 s
 *    → picked up by receiver.py which forwards to Siyana
 *  - Polls GET http://<PC_IP>:5000/command every 5 s
 *    → if "STOP" → stops the stepper motor
 *    → if "START" → resumes the stepper motor
 *
 * Wiring:
 *  - Stepper driver STEP pin  → GPIO 25
 *  - Stepper driver DIR  pin  → GPIO 26
 *  - Stepper driver EN   pin  → GPIO 27  (LOW = enabled)
 *  - Hall-effect sensor       → GPIO 34  (interrupt, counts pulses/min)
 *  - DS18B20 data wire        → GPIO 4   (with 4.7 kΩ pull-up to 3.3 V)
 *
 * Libraries required (PlatformIO / Arduino IDE):
 *  - WiFi (built-in ESP32)
 *  - HTTPClient (built-in ESP32)
 *  - ArduinoJson  ≥ 6.x
 *  - OneWire + DallasTemperature (for DS18B20)
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ── Wi-Fi credentials ────────────────────────────────────────────────────────
const char* WIFI_SSID     = "YOUR_SSID";
const char* WIFI_PASSWORD = "YOUR_PASSWORD";

// ── PC receiver address ───────────────────────────────────────────────────────
const char* RECEIVER_IP   = "192.168.1.100";   // IP of the PC running receiver.py
const uint16_t RECEIVER_PORT = 5000;

// ── Pin definitions ───────────────────────────────────────────────────────────
static constexpr int PIN_STEP      = 25;
static constexpr int PIN_DIR       = 26;
static constexpr int PIN_EN        = 27;
static constexpr int PIN_HALL      = 34;
static constexpr int PIN_DS18B20   = 4;

// ── Timing ────────────────────────────────────────────────────────────────────
static constexpr unsigned long SEND_INTERVAL_MS    = 2000UL;   // Serial publish
static constexpr unsigned long COMMAND_INTERVAL_MS = 5000UL;   // Command poll

// ── Stepper ───────────────────────────────────────────────────────────────────
static constexpr int STEP_DELAY_US = 800;   // microseconds between steps
static volatile bool motorRunning  = true;

// ── RPM measurement ───────────────────────────────────────────────────────────
static volatile uint32_t pulseCount = 0;
static uint32_t lastRpmCalcMs       = 0;
static float currentRpm             = 0.0f;
static constexpr uint8_t PULSES_PER_REV = 1;  // adjust for your magnet count

// ── Temperature ───────────────────────────────────────────────────────────────
OneWire oneWire(PIN_DS18B20);
DallasTemperature sensors(&oneWire);
static float currentTemp = 0.0f;

// ── Timestamps ───────────────────────────────────────────────────────────────
static unsigned long lastSendMs    = 0;
static unsigned long lastCommandMs = 0;

// ─────────────────────────────────────────────────────────────────────────────

void IRAM_ATTR onHallPulse() {
    pulseCount++;
}

void connectWifi() {
    Serial.print("[WiFi] Connecting");
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    while (WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.print('.');
    }
    Serial.printf("\n[WiFi] Connected — IP: %s\n", WiFi.localIP().toString().c_str());
}

void pollCommand() {
    if (WiFi.status() != WL_CONNECTED) return;

    HTTPClient http;
    String url = String("http://") + RECEIVER_IP + ":" + RECEIVER_PORT + "/command";
    http.begin(url);
    int code = http.GET();

    if (code == 200) {
        String body = http.getString();
        StaticJsonDocument<128> doc;
        if (deserializeJson(doc, body) == DeserializationError::Ok) {
            const char* cmd = doc["command"] | "NONE";
            if (strcmp(cmd, "STOP") == 0 && motorRunning) {
                motorRunning = false;
                digitalWrite(PIN_EN, HIGH);   // disable driver
                Serial.println("[motor] STOP received — motor disabled");
            } else if (strcmp(cmd, "START") == 0 && !motorRunning) {
                motorRunning = true;
                digitalWrite(PIN_EN, LOW);    // enable driver
                Serial.println("[motor] START received — motor enabled");
            }
        }
    }
    http.end();
}

void stepMotor() {
    if (!motorRunning) return;
    digitalWrite(PIN_STEP, HIGH);
    delayMicroseconds(STEP_DELAY_US);
    digitalWrite(PIN_STEP, LOW);
    delayMicroseconds(STEP_DELAY_US);
}

void setup() {
    Serial.begin(115200);

    // Stepper pins
    pinMode(PIN_STEP, OUTPUT);
    pinMode(PIN_DIR,  OUTPUT);
    pinMode(PIN_EN,   OUTPUT);
    digitalWrite(PIN_DIR, HIGH);
    digitalWrite(PIN_EN, LOW);   // enable driver

    // Hall-effect interrupt
    pinMode(PIN_HALL, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallPulse, RISING);

    // DS18B20
    sensors.begin();

    connectWifi();

    lastSendMs    = millis();
    lastCommandMs = millis();
    lastRpmCalcMs = millis();
}

void loop() {
    unsigned long now = millis();

    // ── Run stepper ───────────────────────────────────────────────────────────
    stepMotor();

    // ── Compute RPM every second ──────────────────────────────────────────────
    if (now - lastRpmCalcMs >= 1000) {
        uint32_t pulses = pulseCount;
        pulseCount = 0;
        currentRpm = (float)pulses / PULSES_PER_REV * 60.0f;
        lastRpmCalcMs = now;
    }

    // ── Publish sensor data over Serial every 2 s ─────────────────────────────
    if (now - lastSendMs >= SEND_INTERVAL_MS) {
        lastSendMs = now;

        sensors.requestTemperatures();
        currentTemp = sensors.getTempCByIndex(0);
        if (currentTemp == DEVICE_DISCONNECTED_C) currentTemp = 0.0f;

        StaticJsonDocument<64> doc;
        doc["temperature"] = round(currentTemp * 10.0f) / 10.0f;
        doc["rpm"]         = (int)currentRpm;
        serializeJson(doc, Serial);
        Serial.println();
    }

    // ── Poll command from receiver.py every 5 s ───────────────────────────────
    if (now - lastCommandMs >= COMMAND_INTERVAL_MS) {
        lastCommandMs = now;
        pollCommand();
    }
}
