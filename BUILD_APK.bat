@echo off
setlocal
cd /d "%~dp0"
title Hecto - Final Android APK Build

echo ==============================================
echo HECTO - FINAL ANDROID APK BUILD
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not in PATH.
  goto failed
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm is not installed or not in PATH.
  goto failed
)
where eas >nul 2>nul
if errorlevel 1 (
  echo ERROR: EAS CLI is not installed or not in PATH.
  echo Install it once with: npm install -g eas-cli
  goto failed
)

echo [1/3] Installing project dependencies...
call npm install
if errorlevel 1 goto failed

echo.
echo [2/3] Checking TypeScript...
call npx tsc --noEmit
if errorlevel 1 goto failed

echo.
echo [3/3] Starting cloud APK build...
call eas build -p android --profile preview
if errorlevel 1 goto failed

echo.
echo ==============================================
echo BUILD COMMAND FINISHED. Check the EAS build link above.
echo ==============================================
pause
exit /b 0

:failed
echo.
echo BUILD STOPPED. Read the error above before continuing.
pause
exit /b 1
