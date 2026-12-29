#!/bin/sh
# simula 3 servidores nuevos y vacíos: cada uno es un contenedor que solo
# recibe la credencial y baja las variables por su cuenta.
cd "$(dirname "$0")"
. ./credencial.sh
for n in 1 2 3; do
  echo "--- servidor $n"
  docker run --rm --network host -v "$PWD/app:/app:ro" -w /app \
    -e INFISICAL_URL -e INFISICAL_PROJECT_ID -e INFISICAL_CLIENT_ID -e INFISICAL_CLIENT_SECRET \
    node:22-alpine node app.js
done
