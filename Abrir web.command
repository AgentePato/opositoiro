#!/bin/bash
# Doble clic en el Finder: abre la web en este Mac. Cierra esta ventana para apagarla.
cd "$(dirname "$0")" || exit 1
PUERTO=8017
URL="http://localhost:$PUERTO/"
if curl -s -o /dev/null "$URL"; then open "$URL"; exit 0; fi
echo "Web abierta en $URL"
echo "Deja esta ventana abierta mientras practicas."
(sleep 1; open "$URL") &
exec python3 -m http.server "$PUERTO" --bind 127.0.0.1
