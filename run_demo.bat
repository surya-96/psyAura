@echo off
title PsyAura Demo Launcher
color 0A

echo.
echo ==========================================
echo          🚀 PsyAura Demo Launcher
echo ==========================================
echo.

echo 📁 Navigating to project directory...
cd /d "F:\final year project"

echo 📍 Current directory: %CD%
echo.

echo 🔍 Checking files...
if exist "simple_demo.js" (
    echo ✅ Backend demo file found
) else (
    echo ❌ Backend demo file missing
    pause
    exit
)

if exist "frontend\package.json" (
    echo ✅ Frontend files found
) else (
    echo ❌ Frontend files missing
    pause
    exit
)

echo.
echo 🚀 Starting PsyAura Demo...
echo.

echo 🟢 Starting Backend Server (Port 4000)...
start "PsyAura Backend" cmd /c "cd /d "F:\final year project" && node simple_demo.js && pause"

echo ⏳ Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak > nul

echo 🟢 Starting Frontend Server (Port 3000)...
start "PsyAura Frontend" cmd /c "cd /d "F:\final year project\frontend" && npm start"

echo.
echo ✅ Demo servers are starting!
echo.
echo 🌐 Frontend: http://localhost:3000
echo 🔧 Backend:  http://localhost:4000
echo.
echo 💡 Wait 30-60 seconds for full startup
echo 💡 Then visit: http://localhost:3000
echo.
echo Press any key to exit this launcher...
pause > nul
