#!/bin/bash
# Start Expo + cloudflared tunnel for external access
set -e

MOBILE_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$MOBILE_DIR"

echo "=== Starting Expo mobile dev server ==="

# Kill any existing processes
pkill -f "expo start" 2>/dev/null || true
pkill -f "cloudflared tunnel" 2>/dev/null || true
sleep 1

# Open port 8081 in iptables (idempotent)
sudo iptables -C INPUT -p tcp --dport 8081 -j ACCEPT 2>/dev/null || \
  sudo iptables -I INPUT 1 -p tcp --dport 8081 -j ACCEPT

# Start Expo in the background (web mode, public host)
echo "[1/2] Starting Metro bundler on port 8081..."
REACT_NATIVE_PACKAGER_HOSTNAME=34.76.107.154 \
  nohup npx expo start --web --lan --port 8081 \
  > /tmp/expo-start.log 2>&1 &
EXPO_PID=$!
echo "  Expo PID: $EXPO_PID"

# Wait for Metro to be ready
echo "  Waiting for Metro..."
for i in $(seq 1 30); do
  if curl -s http://localhost:8081/status 2>/dev/null | grep -q running; then
    echo "  Metro is ready."
    break
  fi
  sleep 1
done

# Start cloudflared tunnel (for internet access when GCP firewall blocks 8081)
echo "[2/2] Starting Cloudflare tunnel..."
CLOUDFLARED_BIN="${CLOUDFLARED_BIN:-/tmp/cloudflared}"
if [ ! -x "$CLOUDFLARED_BIN" ]; then
  echo "  Downloading cloudflared..."
  curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
    -o /tmp/cloudflared
  chmod +x /tmp/cloudflared
  CLOUDFLARED_BIN=/tmp/cloudflared
fi

nohup "$CLOUDFLARED_BIN" tunnel --url http://localhost:8081 \
  > /tmp/cloudflared.log 2>&1 &
echo "  cloudflared PID: $!"

# Wait for tunnel URL
echo "  Waiting for tunnel URL..."
for i in $(seq 1 30); do
  TUNNEL_URL=$(grep -oP 'https://\S+\.trycloudflare\.com' /tmp/cloudflared.log 2>/dev/null | head -1)
  if [ -n "$TUNNEL_URL" ]; then
    break
  fi
  sleep 1
done

echo ""
echo "============================================================"
echo " Siyana CMMS Mobile App - Access Information"
echo "============================================================"
echo ""
echo " Web browser (via Cloudflare tunnel):"
echo "   $TUNNEL_URL"
echo ""
echo " Direct access (requires GCP firewall rule for port 8081):"
echo "   http://34.76.107.154:8081"
echo ""
echo " Expo Go (QR code - requires GCP firewall rule for port 8081):"
echo "   exp://34.76.107.154:8081"
echo "   - OR enter manually in Expo Go:"
echo "   exp+$TUNNEL_URL"
echo ""
echo " Backend API: http://34.76.107.154:8080"
echo "============================================================"
echo ""
echo " Logs:"
echo "   Expo:       tail -f /tmp/expo-start.log"
echo "   Cloudflare: tail -f /tmp/cloudflared.log"
echo ""
echo " To add permanent GCP firewall rule (run once):"
echo "   gcloud compute firewall-rules create allow-expo-8081 \\"
echo "     --allow tcp:8081 --source-ranges 0.0.0.0/0 \\"
echo "     --description 'Expo Metro bundler'"
