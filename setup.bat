@echo off
rem ==========================================================================
rem  Meowcord setup - downloads everything the app needs (Windows 10/11 x64)
rem
rem    setup.bat          Node.js + npm packages + node.exe for the build
rem                       + Meowcord.exe from the latest GitHub Release
rem    setup.bat build    the same, then builds Meowcord.exe from this source
rem
rem  Double-click it or run it in a terminal. Internet is required.
rem ==========================================================================
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

set "DO_BUILD=0"
if /i "%~1"=="build" set "DO_BUILD=1"

set "REPO_URL=https://github.com/Lucalilo10/Meowcord"
set "RELEASE_EXE=%REPO_URL%/releases/latest/download/Meowcord.exe"
set "NODE_INDEX=https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt"
set "TOOLS=%~dp0.tools"
set "PORTABLE_NODE=%TOOLS%\node"
set "NSIS_CACHE=%LOCALAPPDATA%\electron-builder\Cache\nsis"
set "NSIS_BINS=https://github.com/electron-userland/electron-builder-binaries/releases/download"

echo.
echo  Meowcord setup
echo  ==============
echo.

rem --- Windows tools used below (curl and tar ship with Windows 10/11) ---
where curl.exe >nul 2>nul
if errorlevel 1 (
  echo  ERROR: curl.exe was not found. It ships with Windows 10/11 - update Windows and try again.
  goto :fail
)
where tar.exe >nul 2>nul
if errorlevel 1 (
  echo  ERROR: tar.exe was not found. It ships with Windows 10/11 - update Windows and try again.
  goto :fail
)

rem ==========================================================================
rem  1) Node.js 22.13 or newer. Uses the installed Node if it is new enough,
rem     otherwise downloads a portable copy into .tools\node (nothing is
rem     installed system-wide).
rem ==========================================================================
for /f "tokens=1,2 delims=v." %%a in ('node -v 2^>nul') do (
  if %%a GTR 22 set "NODE_OK=1"
  if %%a EQU 22 if %%b GEQ 13 set "NODE_OK=1"
)
if not defined NODE_OK goto :node_maybe_portable

set "NODE_DIR="
for /f "delims=" %%p in ('where node.exe 2^>nul') do if not defined NODE_DIR set "NODE_DIR=%%~dpp"
for /f "delims=" %%v in ('node -v') do echo  [1/4] Using installed Node.js %%v
goto :node_ready

:node_maybe_portable
if not exist "%PORTABLE_NODE%\node.exe" goto :node_download
set "PATH=%PORTABLE_NODE%;%PATH%"
set "NODE_DIR=%PORTABLE_NODE%\"
for /f "delims=" %%v in ('node -v') do echo  [1/4] Using portable Node.js %%v
goto :node_ready

:node_download
echo  [1/4] Node.js 22.13+ not found - downloading portable Node.js...
set "NODE_ZIP="
for /f "usebackq tokens=2" %%f in (`curl.exe -fsSL %NODE_INDEX% ^| findstr /i /c:"win-x64.zip"`) do set "NODE_ZIP=%%f"
if not defined NODE_ZIP (
  echo        ERROR: could not find the Node.js download on nodejs.org. Check your internet and try again.
  goto :fail
)
if not exist "%TOOLS%" mkdir "%TOOLS%"
curl.exe -fSL --retry 3 -o "%TOOLS%\!NODE_ZIP!" "https://nodejs.org/dist/latest-v22.x/!NODE_ZIP!"
if errorlevel 1 (
  echo        ERROR: the Node.js download failed. Check your internet and try again.
  goto :fail
)
if exist "%PORTABLE_NODE%" rmdir /s /q "%PORTABLE_NODE%"
mkdir "%PORTABLE_NODE%"
tar.exe -xf "%TOOLS%\!NODE_ZIP!" -C "%PORTABLE_NODE%" --strip-components=1
if errorlevel 1 (
  rmdir /s /q "%PORTABLE_NODE%" 2>nul
  echo        ERROR: could not unpack the Node.js download. Please try again.
  goto :fail
)
del /q "%TOOLS%\!NODE_ZIP!" >nul 2>nul
set "PATH=%PORTABLE_NODE%;%PATH%"
set "NODE_DIR=%PORTABLE_NODE%\"
for /f "delims=" %%v in ('node -v') do echo        portable Node.js %%v is ready

:node_ready
set "NODE_EXE=%NODE_DIR%node.exe"
set "NPM_CMD=%NODE_DIR%npm.cmd"

rem ==========================================================================
rem  2) node.exe - the Node runtime that gets bundled into Meowcord.exe
rem ==========================================================================
if not exist "client\runtime" mkdir "client\runtime"
copy /y "%NODE_EXE%" "client\runtime\node.exe" >nul
if errorlevel 1 (
  echo  ERROR: could not copy node.exe into client\runtime.
  goto :fail
)
echo  [2/4] Node runtime ready: client\runtime\node.exe

rem ==========================================================================
rem  3) npm packages for the server and the desktop app
rem ==========================================================================
echo  [3/4] Installing server packages...
pushd "server"
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 (
  popd
  echo  ERROR: "npm install" failed in server. Read the messages above and try again.
  goto :fail
)
popd
echo  [3/4] Installing desktop app packages...
pushd "client"
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 (
  popd
  echo  ERROR: "npm install" failed in client. Read the messages above and try again.
  goto :fail
)
popd
echo  [3/4] Packages ready.

if "%DO_BUILD%"=="1" goto :build

rem ==========================================================================
rem  4) Meowcord.exe - the ready-to-run app from the latest GitHub Release
rem ==========================================================================
if exist "Meowcord.exe" (
  echo  [4/4] Meowcord.exe is already here - keeping it
  echo        ^(delete Meowcord.exe and run setup.bat again to download the latest release^)
  goto :done
)
echo  [4/4] Downloading Meowcord.exe from the latest GitHub Release...
curl.exe -fSL --retry 3 -o "Meowcord.exe.part" "%RELEASE_EXE%"
if errorlevel 1 (
  del /q "Meowcord.exe.part" >nul 2>nul
  echo        ERROR: could not download Meowcord.exe. Check your internet and try again.
  goto :fail
)
move /y "Meowcord.exe.part" "Meowcord.exe" >nul
if errorlevel 1 (
  echo        ERROR: could not save Meowcord.exe.
  goto :fail
)
echo  [4/4] Meowcord.exe downloaded.
goto :done

:build
rem ==========================================================================
rem  4) Build Meowcord.exe from this source (npm run dist)
rem ==========================================================================
echo  [4/4] Building Meowcord.exe from source - this takes a few minutes...
echo.

set "SEVENZA=%CD%\client\node_modules\7zip-bin\win\x64\7za.exe"
if not exist "%SEVENZA%" (
  echo  ERROR: 7za.exe is missing - the "npm install" in client did not finish properly.
  goto :fail
)

rem electron-builder only fetches NSIS for installer targets, but the launcher
rem packer (client\build\make-launcher.js) needs it too. Put it in the same
rem cache folder electron-builder uses, unless it is already there.
set "NSIS_DIR="
for /d %%d in ("%NSIS_CACHE%\nsis-*") do if exist "%%~fd\Bin\makensis.exe" set "NSIS_DIR=%%~fd"
if defined NSIS_DIR goto :nsis_ready
echo        Getting the NSIS packer...
if not exist "%NSIS_CACHE%" mkdir "%NSIS_CACHE%"
set "TMPNSIS=%TEMP%\meowcord-nsis"
if exist "!TMPNSIS!" rmdir /s /q "!TMPNSIS!"
mkdir "!TMPNSIS!"
curl.exe -fSL --retry 3 -o "!TMPNSIS!\nsis.7z" "%NSIS_BINS%/nsis-3.0.4.1/nsis-3.0.4.1.7z"
if errorlevel 1 (
  echo        ERROR: could not download NSIS. Check your internet and try again.
  goto :fail
)
curl.exe -fSL --retry 3 -o "!TMPNSIS!\nsis-resources.7z" "%NSIS_BINS%/nsis-resources-3.4.1/nsis-resources-3.4.1.7z"
if errorlevel 1 (
  echo        ERROR: could not download NSIS resources. Check your internet and try again.
  goto :fail
)
"%SEVENZA%" x -y -o"!NSIS_CACHE!\nsis-3.0.4.1" "!TMPNSIS!\nsis.7z" >nul
if errorlevel 1 (
  echo        ERROR: could not unpack NSIS.
  goto :fail
)
"%SEVENZA%" x -y -o"!NSIS_CACHE!\nsis-resources-3.4.1" "!TMPNSIS!\nsis-resources.7z" >nul
if errorlevel 1 (
  echo        ERROR: could not unpack NSIS resources.
  goto :fail
)
rmdir /s /q "!TMPNSIS!" 2>nul

:nsis_ready
pushd "client"
call "%NPM_CMD%" run dist
if errorlevel 1 (
  popd
  echo.
  echo  ERROR: the build failed. Read the messages above, then try again.
  goto :fail
)
popd
if not exist "Meowcord.exe" (
  echo  ERROR: the build finished but Meowcord.exe was not found in the project folder.
  goto :fail
)
echo  [4/4] Meowcord.exe was built from source.

:done
echo.
echo  ======================================================================
echo   Everything is ready.
echo.
echo   Run the app:   double-click Meowcord.exe
echo   From source:   start-server.bat + start-client.bat
echo   Rebuild exe:   setup.bat build
echo  ======================================================================
echo.
pause
endlocal
exit /b 0

:fail
echo.
echo  Setup stopped. Fix the problem above and run setup.bat again.
echo.
pause
endlocal
exit /b 1
