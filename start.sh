#!/bin/bash
echo "Starting Siyana CMMS..."

cd "$(dirname "$0")"
docker compose up -d

echo "Waiting for backend to be ready..."
sleep 30

echo "Siyana CMMS is running!"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8080"
echo "  MinIO:    http://localhost:9000"
