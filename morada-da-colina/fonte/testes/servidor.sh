#!/bin/sh
# Sobe um servidor local na porta 8765 servindo a pasta morada-da-colina (se já estiver de pé, não faz nada).
# Precisa rodar de novo depois de cada build se o servidor tiver caído.
# Linux, Mac e Windows (Git Bash). MDC_PYTHON escolhe o Python; no Windows o "python3" pode ser só o atalho da Microsoft Store, por isso cada um é testado antes.
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
no_ar() { curl -s -o /dev/null http://127.0.0.1:8765/index.html; }
no_ar && exit 0
PY=
for p in "$MDC_PYTHON" python3 python "$HOME/.venvs/morada/Scripts/python.exe"; do
  [ -n "$p" ] && "$p" -c "" >/dev/null 2>&1 && { PY="$p"; break; }
done
[ -n "$PY" ] || { echo "servidor.sh: não achei o Python (defina MDC_PYTHON com o caminho dele)"; exit 1; }
cd "$DIR" || exit 1
if command -v setsid >/dev/null 2>&1; then setsid nohup "$PY" -m http.server 8765 >/dev/null 2>&1 </dev/null &
else nohup "$PY" -m http.server 8765 >/dev/null 2>&1 </dev/null & fi
for i in 1 2 3 4 5 6 7 8 9 10; do no_ar && exit 0; sleep 0.5; done
echo "servidor.sh: o servidor não respondeu na porta 8765"; exit 1
