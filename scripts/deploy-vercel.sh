#!/bin/bash

# Vercel deployment script
# Prepares the project for Vercel deployment

echo "🚀 Preparing Emotion Recognition Platform for Vercel deployment..."

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Installing..."
    npm install -g vercel
fi

# Login to Vercel (if not already logged in)
echo "🔐 Checking Vercel authentication..."
if ! vercel whoami &> /dev/null; then
    echo "Please login to Vercel:"
    vercel login
fi

# Set up environment variables
echo "⚙️ Setting up environment variables..."
if [ ! -f ".env.vercel" ]; then
    echo "❌ .env.vercel file not found. Creating template..."
    cp .env.vercel.example .env.vercel || echo "Please create .env.vercel file manually"
fi

# Optimize frontend build
echo "🔧 Optimizing frontend for Vercel..."
cd frontend
npm install
npm run build
cd ..

# Verify Vercel configuration
echo "✅ Verifying vercel.json configuration..."
if [ ! -f "vercel.json" ]; then
    echo "❌ vercel.json not found!"
    exit 1
fi

# Deploy to Vercel
echo "🚀 Deploying to Vercel..."
read -p "Deploy to production? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    vercel --prod
else
    vercel
fi

echo "✅ Deployment process completed!"
echo "📖 Check VERCEL_DEPLOYMENT.md for detailed instructions"