#!/bin/bash
set -e

echo "=== Siyana CMMS Mobile Startup ==="

# 1. Start Docker daemon
echo "[1/5] Starting Docker..."
sudo systemctl start docker

# 2. Start backend services
echo "[2/5] Starting backend services..."
cd /home/anesme/siyana
docker compose up -d

# 3. Kill any existing ngrok and start a fresh tunnel
echo "[3/5] Starting ngrok tunnel on port 8080..."
pkill ngrok 2>/dev/null || true
sleep 1
ngrok http 8080 --log=stdout > /tmp/ngrok.log 2>&1 &

# 4. Wait for ngrok API to be ready, then get the HTTPS URL
echo "[4/5] Waiting for ngrok tunnel..."
MAX_RETRIES=15
RETRY=0
NGROK_URL=""
while [ $RETRY -lt $MAX_RETRIES ]; do
  sleep 2
  NGROK_URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    for t in data.get('tunnels', []):
        url = t.get('public_url', '')
        if url.startswith('https'):
            print(url)
            break
except:
    pass
" 2>/dev/null)
  if [ -n "$NGROK_URL" ]; then
    break
  fi
  RETRY=$((RETRY + 1))
  echo "  Retrying... ($RETRY/$MAX_RETRIES)"
done

if [ -z "$NGROK_URL" ]; then
  echo ""
  echo "WARNING: Could not get ngrok URL after $MAX_RETRIES attempts."
  echo "         The mobile app will fall back to Expo auto-detected host:8080."
  echo "         This only works if the phone and PC are on the same network."
  echo ""
  # Clear API_URL so config.ts falls back to Expo auto-detection
  echo "API_URL=" > /home/anesme/siyana/mobile/.env
else
  echo "  ngrok URL: $NGROK_URL"
  echo "API_URL=$NGROK_URL" > /home/anesme/siyana/mobile/.env
  echo "  Updated mobile/.env"
fi

# 5. Start Expo
echo "[5/5] Starting Expo..."
echo ""
cd /home/anesme/siyana/mobile
npx expo start
