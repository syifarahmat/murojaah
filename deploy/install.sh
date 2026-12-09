#!/usr/bin/env bash
set -euo pipefail
# One Click Install For Murojaah Server (AlmaLinux / RHEL With dnf).
# Installs Node.js 24 LTS (NodeSource) And cloudflared. Safe To Re-Run.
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
if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root." >&2
  exit 1
fi
command -v dnf >/dev/null 2>&1 || { echo "dnf not found; this script targets AlmaLinux/RHEL." >&2; exit 1; }
if command -v node >/dev/null 2>&1 && node --version | grep -q "^v24\."; then
  echo "Node.js $(node --version) already installed, skipping."
else
  echo "Installing Node.js 24 LTS..."
  dnf install -y curl ca-certificates
  curl -fsSL https://rpm.nodesource.com/setup_24.x -o /tmp/nodesetup24.sh
  bash /tmp/nodesetup24.sh
  dnf install -y nodejs
  echo "Node.js $(node --version) installed."
fi
if command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared already installed, skipping."
else
  echo "Installing cloudflared..."
  curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-x86_64.rpm -o /tmp/cloudflared.rpm
  dnf install -y /tmp/cloudflared.rpm
  echo "cloudflared installed."
fi
if command -v pnpm >/dev/null 2>&1; then
  echo "pnpm $(pnpm --version) already installed, skipping."
elif npm install -g pnpm@10.34.9 >/dev/null 2>&1; then
  echo "pnpm $(pnpm --version) installed via npm."
elif curl -fsSL https://get.pnpm.io/install.sh | sh - >/dev/null 2>&1; then
  echo "pnpm installed via standalone installer (may need a new shell for PATH)."
else
  echo "pnpm install failed (not needed to run the app), continuing."
fi
mkdir -p "$APP_DIR/logs"
echo "Install done. Run ./start.sh to launch the app and tunnel."
