# Emotion Recognition Platform - Production Deployment Guide

## Overview

This document provides comprehensive instructions for deploying the Emotion Recognition Platform in a production environment using Docker containers, SSL/TLS encryption, monitoring, and automated backup systems.

## 🚀 Quick Start

### Prerequisites

1. **Docker & Docker Compose** (latest versions)
2. **Git** for repository management
3. **OpenSSL** for SSL certificate generation
4. **Domain name** pointed to your server
5. **Server requirements**: 4GB RAM, 2 CPU cores, 50GB storage

### One-Command Deployment

```bash
# Linux/macOS
./scripts/deploy.sh

# Windows
scripts\deploy.bat
```

## 📋 Detailed Setup

### 1. Environment Configuration

1. Clone the repository:
```bash
git clone <your-repo-url>
cd emotion-recognition-platform
```

2. Create environment file:
```bash
cp .env.example .env
```

3. **CRITICAL**: Edit `.env` file with your production values:
```bash
# Required - MUST be changed for security
SECRET_KEY=your-super-secret-key-minimum-32-characters
JWT_SECRET_KEY=your-jwt-secret-key-minimum-32-characters
POSTGRES_PASSWORD=your-secure-database-password

# Domain configuration
DOMAIN_NAME=your-domain.com
CORS_ORIGINS=https://your-domain.com,https://www.your-domain.com
ALLOWED_HOSTS=your-domain.com,www.your-domain.com

# Optional services
GRAFANA_PASSWORD=your-grafana-admin-password
```

### 2. SSL Certificate Setup

#### Option A: Let's Encrypt (Recommended for production)
```bash
# Install certbot
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certificates
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem ssl/key.pem
```

#### Option B: Self-signed (Development)
```bash
openssl req -x509 -newkey rsa:4096 -keyout ssl/key.pem -out ssl/cert.pem -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/CN=your-domain.com"
```

### 3. Deploy Services

```bash
# Production deployment with monitoring
docker-compose -f docker-compose.production.yml up -d

# Basic deployment
docker-compose up -d
```

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Load Balancer (Nginx)                   │
├─────────────────────────────────────────────────────────────┤
│  Frontend (React)  │  Backend API (FastAPI)  │  WebSocket  │
├─────────────────────────────────────────────────────────────┤
│    PostgreSQL     │      Redis Cache        │   Models    │
├─────────────────────────────────────────────────────────────┤
│  Prometheus       │      Grafana           │   Logging   │
└─────────────────────────────────────────────────────────────┘
```

## 🐳 Docker Configuration

### Multi-stage Build Process

1. **Frontend Build**: Node.js compilation to static files
2. **Backend Build**: Python dependencies and ML libraries
3. **Production**: Minimal runtime with Nginx reverse proxy

### Container Security

- Non-root user execution
- Read-only file systems where possible
- Limited network access
- Security scanning with Trivy

### Performance Optimization

- Multi-worker FastAPI with Uvicorn
- Connection pooling for database
- Redis caching for API responses
- Nginx compression and caching

## 📊 Monitoring & Observability

### Prometheus Metrics

- **Application metrics**: Request rates, response times, error rates
- **System metrics**: CPU, memory, disk usage
- **Business metrics**: Emotion detection accuracy, user activity

### Grafana Dashboards

Access at `https://your-domain.com:3000`

- **System Overview**: Resource utilization, service health
- **Application Performance**: API metrics, ML model performance
- **Business Intelligence**: Usage patterns, emotion analytics

### Health Checks

```bash
# Automated health monitoring
./scripts/health-check.sh

# Manual service verification
curl https://your-domain.com/health
```

## 🔒 Security Features

### Application Security

- **JWT Authentication** with secure token rotation
- **Rate limiting** to prevent abuse
- **Input validation** and sanitization
- **CORS protection** with domain whitelisting
- **Content Security Policy** headers

### Infrastructure Security

- **SSL/TLS encryption** for all communications
- **Security headers** (HSTS, CSP, X-Frame-Options)
- **Container security** with non-root users
- **Network isolation** between services

### Data Protection

- **Database encryption** at rest
- **Secure file uploads** with validation
- **Audit logging** for sensitive operations
- **GDPR compliance** features

## 💾 Backup & Recovery

### Automated Backups

```bash
# Daily backup (add to crontab)
0 2 * * * /path/to/scripts/backup.sh

# Manual backup
./scripts/backup.sh
```

### Backup Contents

- **Database**: Full PostgreSQL dump
- **User uploads**: All processed images
- **Trained models**: Custom model weights
- **Configuration**: Environment and compose files

### Disaster Recovery

```bash
# Restore from backup
tar -xzf emotion_recognition_backup_YYYYMMDD_HHMMSS.tar.gz
docker-compose -f docker-compose.production.yml exec postgres psql -U emotion_user -d emotion_recognition < backup/database.sql
```

## 🔄 CI/CD Pipeline

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to server
        run: ./scripts/update.sh
```

### Zero-Downtime Updates

```bash
# Rolling update with health checks
./scripts/update.sh
```

## 🎯 Performance Optimization

### Frontend Optimization

- **Code splitting** for faster loading
- **Image optimization** and lazy loading
- **CDN integration** for static assets
- **Service worker** for offline support

### Backend Optimization

- **Database indexing** for common queries
- **Connection pooling** for database access
- **Async processing** for ML inference
- **Response caching** with Redis

### ML Model Optimization

- **Model quantization** for faster inference
- **Batch processing** for multiple images
- **GPU acceleration** support
- **Model versioning** and A/B testing

## 📈 Scaling Strategies

### Horizontal Scaling

```bash
# Scale application instances
docker-compose -f docker-compose.production.yml up -d --scale emotion-recognition=3

# Load balancer configuration
# Nginx automatically distributes traffic
```

### Database Scaling

- **Read replicas** for query distribution
- **Connection pooling** with PgBouncer
- **Database sharding** for large datasets

### Cloud Deployment

#### AWS Deployment

```bash
# Using ECS Fargate
aws ecs create-cluster --cluster-name emotion-recognition
```

#### Google Cloud Platform

```bash
# Using Cloud Run
gcloud run deploy emotion-recognition --image gcr.io/project/emotion-recognition
```

#### Azure Container Instances

```bash
# Using Azure Container Instances
az container create --resource-group rg --name emotion-recognition
```

## 🚨 Troubleshooting

### Common Issues

1. **SSL Certificate Errors**
   ```bash
   # Check certificate validity
   openssl x509 -in ssl/cert.pem -text -noout
   ```

2. **Database Connection Issues**
   ```bash
   # Check PostgreSQL status
   docker-compose logs postgres
   ```

3. **High Memory Usage**
   ```bash
   # Monitor resource usage
   docker stats
   ```

### Log Analysis

```bash
# Application logs
docker-compose logs emotion-recognition

# Database logs
docker-compose logs postgres

# Nginx access logs
docker-compose exec nginx tail -f /var/log/nginx/access.log
```

### Performance Debugging

```bash
# Check API response times
curl -w "@curl-format.txt" -o /dev/null -s https://your-domain.com/api/health

# Database query analysis
docker-compose exec postgres psql -U emotion_user -d emotion_recognition -c "SELECT * FROM pg_stat_activity;"
```

## 📞 Support & Maintenance

### Regular Maintenance Tasks

1. **Weekly**: Review logs and metrics
2. **Monthly**: Update dependencies and security patches
3. **Quarterly**: Performance optimization review
4. **Annually**: Security audit and penetration testing

### Contact Information

- **Technical Support**: technical-support@your-domain.com
- **Security Issues**: security@your-domain.com
- **Documentation**: https://docs.your-domain.com

## 📚 Additional Resources

- [API Documentation](https://your-domain.com/docs)
- [ML Model Documentation](./docs/models.md)
- [Development Guide](./docs/development.md)
- [Security Guidelines](./docs/security.md)

---

**Last Updated**: $(date)
**Version**: 1.0.0