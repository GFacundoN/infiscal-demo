#!/bin/sh
# levanta infisical en http://localhost:8085
set -e
cd "$(dirname "$0")"
# las llaves del propio gestor se generan una sola vez (no son las de tu app).
if [ ! -f servidor.env ]; then
  cat > servidor.env <<EOT
ENCRYPTION_KEY=$(openssl rand -hex 16)
AUTH_SECRET=$(openssl rand -base64 32)
DB_CONNECTION_URI=postgres://infisical:infisical-demo@db:5432/infisical
REDIS_URL=redis://redis:6379
SITE_URL=http://localhost:8085
TELEMETRY_ENABLED=false
EOT
fi
docker compose up -d
echo "Esperando a que Infisical responda..."
until curl -sf http://localhost:8085/api/status >/dev/null; do sleep 3; done
echo "Listo: http://localhost:8085"
