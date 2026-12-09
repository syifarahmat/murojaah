@echo off
rem Start Murojaah App + Cloudflare Tunnel (Windows).
rem Idempotent: Skips Anything Already Running.
rem Tunnel Token Read From .tunnel-token File Or TUNNEL_TOKEN Environment Variable.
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
if not exist "%APP_DIR%logs" mkdir "%APP_DIR%logs"
if exist "%SCRIPT_DIR%applymigration.cjs" (
  node "%SCRIPT_DIR%applymigration.cjs"
  if errorlevel 1 echo Migration check failed, continuing anyway.
)
if exist "%APP_DIR%.tunnel-token" (
  set /p TUNNEL_TOKEN=<"%APP_DIR%.tunnel-token"
)
curl -fsS --max-time 5 http://localhost:3000/ >nul 2>&1
if not errorlevel 1 (
  echo App already running on :3000.
) else (
  start "Murojaah" /MIN /D "%APP_DIR%" cmd /c "set PORT=3000 && node .output\server\index.mjs >> logs\murojaah.log 2>&1"
  echo App started.
)
tasklist /FI "IMAGENAME eq cloudflared.exe" /NH 2>nul | find /I "cloudflared.exe" >nul
if not errorlevel 1 (
  echo Tunnel already running.
) else (
  if not defined TUNNEL_TOKEN (
    echo Tunnel token not found. Create a .tunnel-token file in %APP_DIR% or set the TUNNEL_TOKEN environment variable.
    exit /b 1
  )
  start "Murojaah Tunnel" /MIN /D "%APP_DIR%" cmd /c "cloudflared tunnel run --token %TUNNEL_TOKEN% >> logs\cloudflared.log 2>&1"
  echo Tunnel started.
)
timeout /t 6 /nobreak >nul
echo --- status ---
curl -s -o nul -w "app HTTP %%{http_code}\n" --max-time 8 http://localhost:3000/
if exist "%APP_DIR%logs\cloudflared.log" (
  findstr /I "Registered tunnel connection" "%APP_DIR%logs\cloudflared.log" || echo tunnel not registered yet
) else (
  echo tunnel log not found yet
)
echo Done.
