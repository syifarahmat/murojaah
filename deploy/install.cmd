@echo off
rem One Click Install For Murojaah Server (Windows, winget).
rem Installs Node.js 24 LTS And cloudflared. Safe To Re-Run.
set "SCRIPT_DIR=%~dp0"
if exist "%SCRIPT_DIR%.output\server\index.mjs" (
  set "APP_DIR=%SCRIPT_DIR%"
) else if exist "%SCRIPT_DIR%server\index.mjs" (
  for %%I in ("%SCRIPT_DIR%..") do set "APP_DIR=%%~fI\"
) else if exist "%SCRIPT_DIR%..\.output\server\index.mjs" (
  for %%I in ("%SCRIPT_DIR%..") do set "APP_DIR=%%~fI\"
) else (
  set "APP_DIR=%SCRIPT_DIR%"
)
node --version 2>nul | findstr /C:"v24." >nul
if not errorlevel 1 (
  echo Node.js 24 already installed, skipping.
) else (
  echo Installing Node.js 24 LTS...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
)
where cloudflared >nul 2>&1
if not errorlevel 1 (
  echo cloudflared already installed, skipping.
) else (
  echo Installing cloudflared...
  winget install -e --id Cloudflare.cloudflared --accept-source-agreements --accept-package-agreements
)
where pnpm >nul 2>&1
if errorlevel 1 call npm install -g pnpm@10.34.9 >nul 2>&1
if errorlevel 1 (
  echo pnpm install failed (not needed to run the app), continuing.
) else (
  echo pnpm ready.
)
if not exist "%APP_DIR%logs" mkdir "%APP_DIR%logs"
echo Install done. Run start.cmd to launch the app and tunnel.
