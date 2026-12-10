#!/bin/sh
# Sobe um servidor local na porta 8765 servindo a pasta morada-da-colina (se já estiver de pé, não faz nada).
# Precisa rodar de novo depois de cada build se o servidor tiver caído.
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
curl -s -o /dev/null localhost:8765/index.html || (cd "$DIR" && setsid nohup python3 -m http.server 8765 >/dev/null 2>&1 & sleep 1)
