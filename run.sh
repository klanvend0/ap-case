#!/bin/bash
set -e

# Auto-create .env files from examples if they don't exist (for local dev)
if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "Created backend/.env from .env.example"
fi
if [ ! -f frontend/.env ]; then
  cp frontend/.env.example frontend/.env
  echo "Created frontend/.env from .env.example"
fi

echo "Starting Energy Monitoring Platform..."
echo "Frontend will be available at http://localhost:3000"
echo "Swagger UI will be available at http://localhost:4000/docs"
echo ""

docker compose up --build
