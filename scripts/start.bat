@echo off
REM Emotion Recognition Platform - Development Server Startup Script (Windows)

echo 🚀 Starting Emotion Recognition Platform
echo ========================================

REM Check if we're in the correct directory
if not exist "README.md" (
    echo [ERROR] Please run this script from the project root directory
    exit /b 1
)

if not exist "backend" (
    echo [ERROR] Backend directory not found
    exit /b 1
)

if not exist "frontend" (
    echo [ERROR] Frontend directory not found
    exit /b 1
)

REM Function to check if a command exists
where python >nul 2>nul
if %errorlevel% equ 0 (
    echo [SUCCESS] Python found
    set PYTHON_CMD=python
) else (
    where python3 >nul 2>nul
    if %errorlevel% equ 0 (
        echo [SUCCESS] Python3 found
        set PYTHON_CMD=python3
    ) else (
        echo [ERROR] Python not found! Please install Python 3.8+
        exit /b 1
    )
)

where node >nul 2>nul
if %errorlevel% equ 0 (
    echo [SUCCESS] Node.js found
) else (
    echo [ERROR] Node.js not found! Please install Node.js 16+
    exit /b 1
)

where npm >nul 2>nul
if %errorlevel% equ 0 (
    echo [SUCCESS] npm found
) else (
    echo [ERROR] npm not found! Please install npm
    exit /b 1
)

REM Parse command line arguments
set BACKEND_ONLY=false
set FRONTEND_ONLY=false

:parse_args
if "%1"=="--backend-only" (
    set BACKEND_ONLY=true
    shift
    goto parse_args
)
if "%1"=="--frontend-only" (
    set FRONTEND_ONLY=true
    shift
    goto parse_args
)
if "%1"=="-h" goto help
if "%1"=="--help" goto help
if not "%1"=="" (
    echo [ERROR] Unknown option: %1
    goto help
)

REM Start servers based on arguments
if "%BACKEND_ONLY%"=="true" (
    call :start_backend_only
    goto end
)

if "%FRONTEND_ONLY%"=="true" (
    call :start_frontend_only
    goto end
)

REM Start both servers
echo [INFO] Starting both backend and frontend servers...

REM Start backend in a new window
echo [INFO] Starting backend server...
start "Backend Server" cmd /c "cd backend && if exist venv\Scripts\activate.bat (call venv\Scripts\activate.bat) && cd src\api && %PYTHON_CMD% main.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend in a new window
echo [INFO] Starting frontend server...
cd frontend
if not exist node_modules (
    echo [INFO] Installing frontend dependencies...
    npm install
)
start "Frontend Server" cmd /c "npm start"

echo.
echo ✅ Both servers are starting!
echo.
echo 📊 Backend API: http://localhost:8000
echo 🌐 Frontend UI: http://localhost:3000
echo 📚 API Docs: http://localhost:8000/docs
echo.
echo [INFO] Servers are running in separate windows
echo [INFO] Close the windows or press Ctrl+C in them to stop servers
goto end

:start_backend_only
echo [INFO] Starting backend server only...
cd backend
if exist venv\Scripts\activate.bat (
    echo [INFO] Activating Python virtual environment...
    call venv\Scripts\activate.bat
)
cd src\api
echo [INFO] Backend server starting on http://localhost:8000
%PYTHON_CMD% main.py
goto end

:start_frontend_only
echo [INFO] Starting frontend server only...
cd frontend
if not exist node_modules (
    echo [INFO] Installing frontend dependencies...
    npm install
)
echo [INFO] Frontend server starting on http://localhost:3000
npm start
goto end

:help
echo Usage: %0 [options]
echo Options:
echo   --backend-only   Start only the backend server
echo   --frontend-only  Start only the frontend server
echo   -h, --help       Show this help message
goto end

:end
pause