# Emotion Recognition Platform - Vercel Deployment

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/emotion-recognition-platform)

## 🚀 Vercel Deployment Guide

This guide covers deploying the Emotion Recognition Platform to Vercel with serverless functions.

### 📋 Prerequisites

1. **Vercel Account** - Sign up at [vercel.com](https://vercel.com)
2. **GitHub Repository** - Fork this repository
3. **Vercel CLI** (optional) - `npm i -g vercel`

### 🚀 One-Click Deployment

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/emotion-recognition-platform)

Click the button above to deploy directly to Vercel.

### 📦 Manual Deployment

#### Option 1: Vercel Dashboard

1. **Connect Repository**:
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Build Settings**:
   - Framework Preset: `Other`
   - Build Command: `cd frontend && npm run build`
   - Output Directory: `frontend/build`
   - Install Command: `cd frontend && npm ci && cd ../backend && pip install -r requirements-vercel.txt`

3. **Environment Variables**:
   ```bash
   ENVIRONMENT=production
   PYTHONPATH=backend
   SECRET_KEY=your-super-secret-key
   JWT_SECRET_KEY=your-jwt-secret-key
   ```

4. **Deploy**: Click "Deploy" button

#### Option 2: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to Vercel
vercel

# Production deployment
vercel --prod
```

### ⚙️ Configuration Files

#### `vercel.json` - Main Configuration
```json
{
  "version": 2,
  "builds": [
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "build" }
    },
    {
      "src": "backend/api/index.py",
      "use": "@vercel/python",
      "config": { "maxLambdaSize": "50mb" }
    }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "/backend/api/index.py" },
    { "src": "/(.*)", "dest": "/frontend/build/$1" }
  ]
}
```

#### `requirements-vercel.txt` - Optimized Dependencies
- Minimal package set for serverless functions
- Excludes heavy ML libraries where possible
- Uses CPU-only TensorFlow for better cold start performance

### 🏗️ Architecture for Vercel

```
Frontend (Static) → Vercel Edge Network
     ↓
API Routes (/api/*) → Serverless Functions
     ↓
In-Memory Storage (Demo) / External Database (Production)
```

### 🔧 Serverless Adaptations

#### Backend Changes
- **Simplified ML Model**: Uses mock predictions for demo
- **In-Memory Storage**: No persistent database (production should use external DB)
- **Optimized Dependencies**: Minimal package set for faster cold starts
- **Stateless Design**: No session management, simplified caching

#### Frontend Changes
- **Base64 API**: All image uploads converted to base64
- **Simplified Features**: Reduced feature set for serverless constraints
- **API Routing**: Uses `/api` prefix for serverless functions

### 📊 Limitations & Considerations

#### Serverless Constraints
- **Cold Start Time**: ~2-5 seconds for ML functions
- **Memory Limit**: 1GB max (3GB for Pro plans)
- **Execution Time**: 30 seconds max (5 minutes for Pro)
- **Package Size**: 50MB max per function

#### Production Recommendations
1. **External Database**: Use PlanetScale, Supabase, or MongoDB Atlas
2. **File Storage**: Use Vercel Blob or AWS S3 for uploads
3. **ML Optimization**: 
   - Use quantized models
   - Consider edge runtime for faster cold starts
   - Implement model caching strategies

### 🔐 Environment Variables

Set these in Vercel Dashboard under Project Settings → Environment Variables:

```bash
# Required
SECRET_KEY=your-super-secret-key-minimum-32-chars
JWT_SECRET_KEY=your-jwt-secret-key-minimum-32-chars

# Optional
SENTRY_DSN=your-sentry-dsn-for-error-tracking
DATABASE_URL=your-external-database-url
```

### 📈 Performance Optimization

#### Frontend Optimization
```json
{
  "scripts": {
    "build": "react-scripts build && npm run optimize",
    "optimize": "npx imagemin 'build/static/**/*.{jpg,png}' --out-dir=build/static/optimized"
  }
}
```

#### Serverless Function Optimization
```python
# Keep imports lightweight
import numpy as np  # Essential
# import tensorflow as tf  # Heavy - use sparingly

# Implement caching
from functools import lru_cache

@lru_cache(maxsize=1)
def load_model():
    # Cache model loading
    pass
```

### 🚨 Troubleshooting

#### Common Issues

1. **Function Timeout**:
   ```bash
   Error: Function execution timed out
   ```
   **Solution**: Optimize model loading, reduce image size

2. **Package Size Exceeded**:
   ```bash
   Error: Serverless Function size exceeded
   ```
   **Solution**: Use `requirements-vercel.txt` with minimal packages

3. **Cold Start Issues**:
   ```bash
   Error: Function cold start too slow
   ```
   **Solution**: Implement proper caching, use lighter models

#### Debugging

```bash
# Check function logs
vercel logs your-deployment-url

# Local development
vercel dev
```

### 🔄 CI/CD Pipeline

#### GitHub Actions for Vercel

```yaml
name: Deploy to Vercel
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

### 📱 Features Available on Vercel

#### ✅ Working Features
- Image upload and emotion detection
- Real-time webcam analysis
- Basic statistics
- Responsive web interface
- API documentation

#### ⚠️ Limited Features
- No persistent data storage
- Simplified ML model (demo purposes)
- No user authentication
- No file storage persistence

#### 🚫 Not Available
- Model training/retraining
- Large batch processing
- Advanced analytics
- Real-time WebSocket connections

### 🌐 Custom Domain

1. **Add Domain in Vercel**:
   - Go to Project Settings → Domains
   - Add your custom domain

2. **Configure DNS**:
   ```
   Type: CNAME
   Name: www
   Value: your-project.vercel.app
   ```

3. **SSL Certificate**: Automatically provisioned by Vercel

### 📊 Monitoring

#### Vercel Analytics
- Automatic performance monitoring
- Real User Monitoring (RUM)
- Core Web Vitals tracking

#### Custom Monitoring
```javascript
// Add to your React app
import { Analytics } from '@vercel/analytics/react';

function App() {
  return (
    <>
      <YourApp />
      <Analytics />
    </>
  );
}
```

### 🔗 Useful Links

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Python Runtime](https://vercel.com/docs/functions/serverless-functions/runtimes/python)
- [Vercel CLI Reference](https://vercel.com/docs/cli)
- [Edge Functions](https://vercel.com/docs/functions/edge-functions)

### 💡 Tips for Success

1. **Keep Functions Small**: Break down complex operations
2. **Optimize Cold Starts**: Cache expensive operations
3. **Use Edge Functions**: For better performance when possible
4. **Monitor Usage**: Watch function execution time and memory
5. **External Services**: Use managed databases and storage

---

**Ready to deploy?** Click the deploy button above or follow the manual steps! 🚀