#!/bin/bash

# Update script for Emotion Recognition Platform
# Handles zero-downtime updates in production

set -e

# Configuration
COMPOSE_FILE="docker-compose.production.yml"
BACKUP_BEFORE_UPDATE=${BACKUP_BEFORE_UPDATE:-true}

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Backup before update
if [ "$BACKUP_BEFORE_UPDATE" = true ]; then
    print_status "Creating backup before update..."
    ./scripts/backup.sh
fi

# Pull latest changes
print_status "Pulling latest changes from repository..."
git pull origin main

# Build new images
print_status "Building new Docker images..."
docker-compose -f $COMPOSE_FILE build --no-cache

# Rolling update - update one service at a time
print_status "Starting rolling update..."

# Scale up with new image
print_status "Scaling up with new image..."
docker-compose -f $COMPOSE_FILE up -d --scale emotion-recognition=2

# Wait for new instance to be healthy
print_status "Waiting for new instance to be healthy..."
sleep 30

# Scale down old instance
print_status "Scaling down old instance..."
docker-compose -f $COMPOSE_FILE up -d --scale emotion-recognition=1

# Update other services
print_status "Updating other services..."
docker-compose -f $COMPOSE_FILE up -d

# Run database migrations if any
print_status "Running database migrations..."
# Add migration commands here

# Verify deployment
print_status "Verifying updated deployment..."
./scripts/health-check.sh

print_success "Update completed successfully!"
print_status "New version is now running"