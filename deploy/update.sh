#!/usr/bin/env bash
set -euo pipefail
git pull
docker build -t devconnect .
docker stop devconnect || true
docker rm devconnect || true
docker run -d --name devconnect --restart unless-stopped --env-file .env -p 127.0.0.1:3000:3000 devconnect
