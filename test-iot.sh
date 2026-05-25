#!/bin/bash
# IoT integration test script
# Tests: login → register device → send data → list devices

BASE_URL="http://localhost:8080"
EMAIL="anesmehidi2000@gmail.com"
PASSWORD="anes7268"
DEVICE_ID="esp32-01"
MACHINE_NAME="Corazza FF220"

echo "============================================"
echo " Siyana IoT Test Script"
echo "============================================"
echo ""

# ── 1. Login ────────────────────────────────────
echo "Step 1: Login"
echo "curl -s -X POST '${BASE_URL}/auth/login' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}'"
echo ""

LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")

echo "Response: $LOGIN_RESPONSE"
echo ""

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "ERROR: Could not extract token. Login failed."
  exit 1
fi

echo "Token: ${TOKEN:0:50}..."
echo ""

# ── 2. Register device ──────────────────────────
echo "Step 2: Register device '${DEVICE_ID}' ('${MACHINE_NAME}')"
echo "curl -s -X POST '${BASE_URL}/iot/devices' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -H 'Authorization: Bearer \$TOKEN' \\"
echo "  -d '{\"deviceId\":\"${DEVICE_ID}\",\"name\":\"${DEVICE_ID}\",\"machineName\":\"${MACHINE_NAME}\"}'"
echo ""

REGISTER_RESPONSE=$(curl -s -X POST "${BASE_URL}/iot/devices" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{\"deviceId\":\"${DEVICE_ID}\",\"name\":\"${DEVICE_ID}\",\"machineName\":\"${MACHINE_NAME}\"}")

echo "Response: $REGISTER_RESPONSE"
echo ""

# ── 3. Send IoT data (no auth required) ─────────
echo "Step 3: Send data — temperature=27.5, rpm=30 (no auth required)"
echo "curl -s -X POST '${BASE_URL}/iot/data' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"deviceId\":\"${DEVICE_ID}\",\"machineName\":\"${MACHINE_NAME}\",\"temperature\":27.5,\"rpm\":30}'"
echo ""

DATA_RESPONSE=$(curl -s -X POST "${BASE_URL}/iot/data" \
  -H "Content-Type: application/json" \
  -d "{\"deviceId\":\"${DEVICE_ID}\",\"machineName\":\"${MACHINE_NAME}\",\"temperature\":27.5,\"rpm\":30}")

echo "Response: $DATA_RESPONSE"
echo ""

# ── 4. Poll pending command (no auth required) ──
echo "Step 4: Poll pending command for '${DEVICE_ID}' (no auth required)"
echo "curl -s '${BASE_URL}/iot/command/${DEVICE_ID}'"
echo ""

CMD_RESPONSE=$(curl -s "${BASE_URL}/iot/command/${DEVICE_ID}")
echo "Response: $CMD_RESPONSE"
echo ""

# ── 5. List all devices ─────────────────────────
echo "Step 5: List all IoT devices"
echo "curl -s '${BASE_URL}/iot/devices' \\"
echo "  -H 'Authorization: Bearer \$TOKEN'"
echo ""

DEVICES_RESPONSE=$(curl -s "${BASE_URL}/iot/devices" \
  -H "Authorization: Bearer ${TOKEN}")

echo "Response: $DEVICES_RESPONSE"
echo ""

echo "============================================"
echo " Done!"
echo "============================================"
