@echo off
chcp 65001 >nul
title UC TENDER - Claude engine test
cd /d "%~dp0server"

where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js is not installed. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

if not exist "node_modules\@anthropic-ai\sdk" (
  echo   Installing packages - one time only, takes a minute...
  call npm install
)

if not exist ".env" copy ".env.example" ".env" >nul

findstr /r /c:"^ANTHROPIC_API_KEY=..*" ".env" >nul
if errorlevel 1 (
  echo.
  echo   STEP 1: Notepad will open now.
  echo   Paste your Anthropic API key right after ANTHROPIC_API_KEY=   then Save and close Notepad.
  echo.
  pause
  notepad ".env"
)
findstr /r /c:"^ANTHROPIC_API_KEY=..*" ".env" >nul
if errorlevel 1 (
  echo   No key found in server\.env - nothing was sent. Stopping.
  pause
  exit /b 1
)

echo.
echo   STEP 2: cost estimate - nothing is sent yet.
call node tools\claude-real.mjs
echo.
set /p GO=  Run for real, with a hard cap of 15 dollars? Type Y and press Enter: 
if /i not "%GO%"=="Y" (
  echo   Cancelled. Nothing was sent.
  pause
  exit /b 0
)

call node tools\claude-real.mjs --go --max-usd=15
if exist "tools\out\claude-report.html" start "" "tools\out\claude-report.html"
echo.
echo   Done. The report opened in your browser: server\tools\out\claude-report.html
pause
