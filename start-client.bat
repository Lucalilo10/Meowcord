@echo off
rem ===== Meowcord desktop app =====
cd /d "%~dp0client"
if not exist node_modules\electron (
  echo Installing dependencies, this happens only once...
  call npm install
  if errorlevel 1 (
    echo.
    echo ERROR: npm install failed. Read the messages above, then try again.
    pause
    exit /b 1
  )
)
call npm start
pause
