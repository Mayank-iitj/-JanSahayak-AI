@echo off
REM Production deployment script for Emotion Recognition Platform (Windows)
REM This script handles the complete deployment process

echo [INFO] Starting production deployment for Emotion Recognition Platform

REM Set default values
if "%DOMAIN_NAME%"=="" set DOMAIN_NAME=localhost
if "%ENVIRONMENT%"=="" set ENVIRONMENT=production
set COMPOSE_FILE=docker-compose.production.yml

echo [INFO] Domain: %DOMAIN_NAME%
echo [INFO] Environment: %ENVIRONMENT%

REM Check prerequisites
echo [INFO] Checking prerequisites...

REM Check if Docker is installed
docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not installed. Please install Docker Desktop first.
    pause
    exit /b 1
)

REM Check if Docker Compose is installed
docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Compose is not installed. Please install Docker Compose first.
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist ".env" (
    echo [WARNING] .env file not found. Creating from .env.example...
    if exist ".env.example" (
        copy ".env.example" ".env"
        echo [WARNING] Please edit .env file with your production settings before continuing.
        pause
    ) else (
        echo [ERROR] .env.example file not found. Cannot create .env file.
        pause
        exit /b 1
    )
)

REM Create necessary directories
echo [INFO] Creating necessary directories...
if not exist "ssl" mkdir ssl
if not exist "logs" mkdir logs
if not exist "data" mkdir data
if not exist "uploads" mkdir uploads
if not exist "models" mkdir models

REM Generate SSL certificates if not exists (requires OpenSSL)
if not exist "ssl\cert.pem" (
    if not exist "ssl\key.pem" (
        echo [INFO] Generating SSL certificates...
        openssl req -x509 -newkey rsa:4096 -keyout ssl\key.pem -out ssl\cert.pem -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/CN=%DOMAIN_NAME%"
        if errorlevel 1 (
            echo [WARNING] OpenSSL not found. Please install OpenSSL or generate SSL certificates manually.
        ) else (
            echo [SUCCESS] SSL certificates generated
        )
    )
)

REM Build and start services
echo [INFO] Building Docker images...
docker-compose -f %COMPOSE_FILE% build --no-cache
if errorlevel 1 (
    echo [ERROR] Failed to build Docker images
    pause
    exit /b 1
)

echo [INFO] Starting services...
docker-compose -f %COMPOSE_FILE% up -d
if errorlevel 1 (
    echo [ERROR] Failed to start services
    pause
    exit /b 1
)

REM Wait for services to be healthy
echo [INFO] Waiting for services to be healthy...
timeout /t 30 /nobreak >nul

REM Initialize database
echo [INFO] Initializing database...
docker-compose -f %COMPOSE_FILE% exec -T emotion-recognition python -c "from backend.src.utils.database import DatabaseManager; db = DatabaseManager(); db.init_db(); print('Database initialized successfully')"

REM Verify deployment
echo [INFO] Verifying deployment...

REM Check if main service is responding (requires curl)
curl -f -s http://localhost/health >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Application health check failed or curl not available
) else (
    echo [SUCCESS] Application is responding on HTTP
)

echo [SUCCESS] Deployment completed successfully!
echo.
echo Service URLs:
echo   Application: https://%DOMAIN_NAME%
echo   API Documentation: https://%DOMAIN_NAME%/docs
echo   Grafana Dashboard: https://%DOMAIN_NAME%:3000 (admin/your-grafana-password)
echo   Prometheus: https://%DOMAIN_NAME%:9090
echo.
echo Log locations:
echo   Application logs: docker-compose -f %COMPOSE_FILE% logs emotion-recognition
echo   All logs: docker-compose -f %COMPOSE_FILE% logs
echo.
echo Management commands:
echo   Stop services: docker-compose -f %COMPOSE_FILE% down
echo   Restart services: docker-compose -f %COMPOSE_FILE% restart
echo   View status: docker-compose -f %COMPOSE_FILE% ps

echo [INFO] Deployment script completed!
pause