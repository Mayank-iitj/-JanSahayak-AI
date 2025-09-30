#!/bin/bash

# Production deployment script for Emotion Recognition Platform
# This script handles the complete deployment process

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Configuration
DOMAIN_NAME=${DOMAIN_NAME:-"localhost"}
ENVIRONMENT=${ENVIRONMENT:-"production"}
COMPOSE_FILE="docker-compose.production.yml"

print_status "Starting production deployment for Emotion Recognition Platform"
print_status "Domain: $DOMAIN_NAME"
print_status "Environment: $ENVIRONMENT"

# Check prerequisites
print_status "Checking prerequisites..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    print_warning ".env file not found. Creating from .env.example..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_warning "Please edit .env file with your production settings before continuing."
        read -p "Press Enter to continue after editing .env file..."
    else
        print_error ".env.example file not found. Cannot create .env file."
        exit 1
    fi
fi

# Load environment variables
if [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Validate required environment variables
required_vars=("SECRET_KEY" "JWT_SECRET_KEY" "POSTGRES_PASSWORD")
for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        print_error "Required environment variable $var is not set in .env file"
        exit 1
    fi
done

# Create necessary directories
print_status "Creating necessary directories..."
mkdir -p ssl logs data uploads models

# Generate SSL certificates if not exists (self-signed for development)
if [ ! -f "ssl/cert.pem" ] || [ ! -f "ssl/key.pem" ]; then
    print_status "Generating SSL certificates..."
    mkdir -p ssl
    openssl req -x509 -newkey rsa:4096 -keyout ssl/key.pem -out ssl/cert.pem -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/CN=$DOMAIN_NAME"
    print_success "SSL certificates generated"
fi

# Build and start services
print_status "Building Docker images..."
docker-compose -f $COMPOSE_FILE build --no-cache

print_status "Starting services..."
docker-compose -f $COMPOSE_FILE up -d

# Wait for services to be healthy
print_status "Waiting for services to be healthy..."
sleep 30

# Check service health
services=("postgres" "redis" "emotion-recognition")
for service in "${services[@]}"; do
    if docker-compose -f $COMPOSE_FILE ps $service | grep -q "Up (healthy)"; then
        print_success "$service is healthy"
    else
        print_warning "$service health check failed or still starting..."
    fi
done

# Initialize database if needed
print_status "Initializing database..."
docker-compose -f $COMPOSE_FILE exec -T emotion-recognition python -c "
from backend.src.utils.database import DatabaseManager
db = DatabaseManager()
db.init_db()
print('Database initialized successfully')
"

# Run database migrations if any
print_status "Running database migrations..."
# Add migration commands here if you implement Alembic

# Verify deployment
print_status "Verifying deployment..."

# Check if main service is responding
if curl -f -s http://localhost/health >/dev/null 2>&1; then
    print_success "Application is responding on HTTP"
else
    print_error "Application is not responding on HTTP"
fi

if curl -f -s -k https://localhost/health >/dev/null 2>&1; then
    print_success "Application is responding on HTTPS"
else
    print_warning "Application is not responding on HTTPS (SSL may need configuration)"
fi

# Display service URLs
print_success "Deployment completed successfully!"
echo ""
echo "Service URLs:"
echo "  Application: https://$DOMAIN_NAME"
echo "  API Documentation: https://$DOMAIN_NAME/docs"
echo "  Grafana Dashboard: https://$DOMAIN_NAME:3000 (admin/your-grafana-password)"
echo "  Prometheus: https://$DOMAIN_NAME:9090"
echo ""
echo "Log locations:"
echo "  Application logs: docker-compose -f $COMPOSE_FILE logs emotion-recognition"
echo "  All logs: docker-compose -f $COMPOSE_FILE logs"
echo ""
echo "Management commands:"
echo "  Stop services: docker-compose -f $COMPOSE_FILE down"
echo "  Restart services: docker-compose -f $COMPOSE_FILE restart"
echo "  View status: docker-compose -f $COMPOSE_FILE ps"
echo "  Scale application: docker-compose -f $COMPOSE_FILE up -d --scale emotion-recognition=3"

print_status "Deployment script completed!"