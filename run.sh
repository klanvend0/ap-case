#!/bin/bash
set -e

echo "Starting Energy Monitoring Platform..."
echo "Frontend will be available at http://localhost:3000"
echo ""

docker compose up --build
