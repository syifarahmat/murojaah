#!/usr/bin/env bash
set -euo pipefail
# Start Murojaah App + Cloudflare Tunnel (Sandbox, No systemd, tini init).
# Idempotent: Skips Anything Already Running.
# Tunnel Token Read From .tunnel-token File Or TUNNEL_TOKEN Environment Variable.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "$SCRIPT_DIR/.output/server/index.mjs" ]; then
  APP_DIR="$SCRIPT_DIR"
elif [ -f "$SCRIPT_DIR/server/index.mjs" ]; then
  APP_DIR="$(dirname "$SCRIPT_DIR")"
elif [ -f "$SCRIPT_DIR/../.output/server/index.mjs" ]; then
  APP_DIR="$(dirname "$SCRIPT_DIR")"
else
  APP_DIR="$SCRIPT_DIR"
fi
LOG_DIR="$APP_DIR/logs"
APP_PID_FILE="$LOG_DIR/murojaah.pid"
TUNNEL_PID_FILE="$LOG_DIR/cloudflared.pid"
mkdir -p "$LOG_DIR"
if [ -f "$APP_DIR/.tunnel-token" ]; then
  TUNNEL_TOKEN="$(tr -d "[:space:]" < "$APP_DIR/.tunnel-token")"
fi
isExecutableRunning() {
  local executable="$1"
  local substring="${2:-}"
  local pid
  local firstArgument
  local commandLine
  for pid in /proc/[0-9]*; do
    pid="${pid#/proc/}"
    firstArgument="$(tr "\000" "\n" < "/proc/$pid/cmdline" 2>/dev/null | head -n 1)"
    [ "$(basename "$firstArgument")" = "$executable" ] || continue
    if [ -n "$substring" ]; then
      commandLine="$(tr "\000" " " < "/proc/$pid/cmdline" 2>/dev/null)"
      case "$commandLine" in
        *"$substring"*) return 0 ;;
      esac
    else
      return 0
    fi
  done
  return 1
}
killExecutableBySubstring() {
  local executable="$1"
  local substring="$2"
  local pid
  local firstArgument
  local commandLine
  for pid in /proc/[0-9]*; do
    pid="${pid#/proc/}"
    firstArgument="$(tr "\000" "\n" < "/proc/$pid/cmdline" 2>/dev/null | head -n 1)"
    [ "$(basename "$firstArgument")" = "$executable" ] || continue
    commandLine="$(tr "\000" " " < "/proc/$pid/cmdline" 2>/dev/null)"
    case "$commandLine" in
      *"$substring"*) kill "$pid" 2>/dev/null || true; echo "Killed stale process $pid." ;;
    esac
  done
}
if [ -f "$SCRIPT_DIR/applymigration.cjs" ]; then
  node "$SCRIPT_DIR/applymigration.cjs" || echo "Migration check failed, continuing anyway."
fi
if curl -fsS --max-time 5 http://localhost:3000/ >/dev/null 2>&1; then
  echo "App already running on :3000."
else
  killExecutableBySubstring "node" ".output/server/index.mjs"
  ( cd "$APP_DIR" && exec setsid env PORT=3000 node .output/server/index.mjs ) >> "$LOG_DIR/murojaah.log" 2>&1 < /dev/null &
  echo "$!" > "$APP_PID_FILE"
  echo "App started."
fi
if isExecutableRunning "cloudflared" "tunnel run"; then
  echo "Tunnel already running."
else
  if [ -z "${TUNNEL_TOKEN:-}" ]; then
    echo "Tunnel token not found. Create a .tunnel-token file in $APP_DIR or set the TUNNEL_TOKEN environment variable." >&2
    exit 1
  fi
  ( exec setsid cloudflared tunnel run --token "$TUNNEL_TOKEN" ) >> "$LOG_DIR/cloudflared.log" 2>&1 < /dev/null &
  echo "$!" > "$TUNNEL_PID_FILE"
  echo "Tunnel started."
fi
sleep 6
echo "--- status ---"
curl -s -o /dev/null -w "app HTTP %{http_code}\n" --max-time 8 http://localhost:3000/ || echo "app HTTP 000"
if [ -f "$LOG_DIR/cloudflared.log" ]; then
  grep -i "Registered tunnel connection" "$LOG_DIR/cloudflared.log" | tail -2 || echo "tunnel not registered yet"
else
  echo "tunnel log not found yet"
fi
echo "Done."
