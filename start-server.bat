@echo off
rem ===== Meowcord server =====
rem 1) Change the invite code below to something only your friends know
set INVITE_CODE=change-me
rem 2) Optional: change the port
set PORT=3000

cd /d "%~dp0server"
if not exist node_modules\express (
  echo Installing dependencies, this happens only once...
  call npm install
  if errorlevel 1 (
    echo.
    echo ERROR: npm install failed. Read the messages above, then try again.
    pause
    exit /b 1
  )
)
node index.js
pause
