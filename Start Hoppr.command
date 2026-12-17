#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if curl --silent --max-time 2 http://127.0.0.1:5174/api/session | grep -q '"local":true'; then
  open http://127.0.0.1:5174/
else
  npm run local -- --open
fi
