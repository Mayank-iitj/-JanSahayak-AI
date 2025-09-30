#!/bin/bash

# Backup script for Emotion Recognition Platform
# Creates backups of data, models, and configuration

set -e

# Configuration
BACKUP_DIR="/backups/emotion-recognition"
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="emotion_recognition_backup_$DATE"
COMPOSE_FILE="docker-compose.production.yml"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

# Create backup directory
mkdir -p "$BACKUP_DIR/$BACKUP_NAME"

print_status "Starting backup process..."

# Backup database
print_status "Backing up PostgreSQL database..."
docker-compose -f $COMPOSE_FILE exec -T postgres pg_dump -U emotion_user emotion_recognition > "$BACKUP_DIR/$BACKUP_NAME/database.sql"

# Backup uploaded files
print_status "Backing up uploaded files..."
docker cp $(docker-compose -f $COMPOSE_FILE ps -q emotion-recognition):/app/uploads "$BACKUP_DIR/$BACKUP_NAME/"

# Backup trained models
print_status "Backing up trained models..."
docker cp $(docker-compose -f $COMPOSE_FILE ps -q emotion-recognition):/app/models "$BACKUP_DIR/$BACKUP_NAME/"

# Backup configuration
print_status "Backing up configuration..."
cp .env "$BACKUP_DIR/$BACKUP_NAME/" 2>/dev/null || true
cp $COMPOSE_FILE "$BACKUP_DIR/$BACKUP_NAME/"

# Create compressed archive
print_status "Creating compressed archive..."
cd "$BACKUP_DIR"
tar -czf "$BACKUP_NAME.tar.gz" "$BACKUP_NAME"
rm -rf "$BACKUP_NAME"

print_success "Backup completed: $BACKUP_DIR/$BACKUP_NAME.tar.gz"

# Cleanup old backups (keep last 7 days)
print_status "Cleaning up old backups..."
find "$BACKUP_DIR" -name "emotion_recognition_backup_*.tar.gz" -mtime +7 -delete

print_success "Backup process completed!"