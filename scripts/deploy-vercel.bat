@echo off
REM Vercel deployment script for Windows
REM Prepares the project for Vercel deployment

echo 🚀 Preparing Emotion Recognition Platform for Vercel deployment...

REM Check if Vercel CLI is installed
vercel --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Vercel CLI not found. Installing...
    npm install -g vercel
)

REM Check if user is logged in to Vercel
echo 🔐 Checking Vercel authentication...
vercel whoami >nul 2>&1
if errorlevel 1 (
    echo Please login to Vercel:
    vercel login
)

REM Set up environment variables
echo ⚙️ Setting up environment variables...
if not exist ".env.vercel" (
    echo ❌ .env.vercel file not found. Please create it manually.
    echo Check .env.vercel.example for template
    pause
)

REM Optimize frontend build
echo 🔧 Optimizing frontend for Vercel...
cd frontend
npm install
npm run build
cd ..

REM Verify Vercel configuration
echo ✅ Verifying vercel.json configuration...
if not exist "vercel.json" (
    echo ❌ vercel.json not found!
    pause
    exit /b 1
)

REM Deploy to Vercel
echo 🚀 Deploying to Vercel...
set /p DEPLOY_PROD="Deploy to production? (y/N): "
if /i "%DEPLOY_PROD%"=="y" (
    vercel --prod
) else (
    vercel
)

echo ✅ Deployment process completed!
echo 📖 Check VERCEL_DEPLOYMENT.md for detailed instructions
pause