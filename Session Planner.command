#!/bin/zsh
# Session Planner — double-click to open.
# Starts the local server if it isn't already running, then opens the browser.

cd "$(dirname "$0")"
PORT=7345
URL="http://localhost:$PORT"

is_up() { /usr/bin/curl -s -o /dev/null --max-time 1 "$URL/api/ping"; }

if ! is_up; then
  # find node regardless of how this shell was launched
  export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
  if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then
    source "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
  fi
  NODE="$(command -v node)"
  if [ -z "$NODE" ]; then
    echo "Could not find node. Install Node.js and try again."
    read -k1 -s
    exit 1
  fi

  nohup "$NODE" app/server.js > /tmp/session-planner.log 2>&1 &
  disown

  for i in {1..50}; do
    is_up && break
    sleep 0.1
  done
  if ! is_up; then
    echo "Server failed to start — see /tmp/session-planner.log"
    read -k1 -s
    exit 1
  fi
fi

open "$URL"
