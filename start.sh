#!/bin/bash
echo "Starting Siyana CMMS..."

# Start Docker containers
cd /home/anesme/siyana
docker-compose up -d

# Wait for backend
echo "Waiting for backend..."
sleep 60

# Start frontend
cd /home/anesme/siyana/frontend
npm start
