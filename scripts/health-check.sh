#!/bin/bash

# Health check script for Emotion Recognition Platform
# Monitors all services and sends alerts if needed

set -e

# Configuration
COMPOSE_FILE="docker-compose.production.yml"
ALERT_EMAIL=${ALERT_EMAIL:-"admin@yourdomain.com"}
LOG_FILE="/app/logs/health_check.log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Logging function
log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
    log_message "INFO: $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
    log_message "SUCCESS: $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
    log_message "WARNING: $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    log_message "ERROR: $1"
}

# Function to send alert
send_alert() {
    local subject="$1"
    local message="$2"
    
    # Send email alert (requires mail command)
    if command -v mail &> /dev/null; then
        echo "$message" | mail -s "$subject" "$ALERT_EMAIL"
    fi
    
    # Log alert
    log_message "ALERT: $subject - $message"
}

# Check Docker services
check_docker_services() {
    print_status "Checking Docker services..."
    
    services=("emotion-recognition" "postgres" "redis" "nginx")
    failed_services=()
    
    for service in "${services[@]}"; do
        if docker-compose -f $COMPOSE_FILE ps $service | grep -q "Up"; then
            print_success "$service is running"
        else
            print_error "$service is not running"
            failed_services+=("$service")
        fi
    done
    
    if [ ${#failed_services[@]} -ne 0 ]; then
        send_alert "Services Down" "The following services are not running: ${failed_services[*]}"
        return 1
    fi
    
    return 0
}

# Check application health endpoints
check_health_endpoints() {
    print_status "Checking health endpoints..."
    
    # Check main application health
    if curl -f -s http://localhost/health >/dev/null 2>&1; then
        print_success "Application health endpoint is responding"
    else
        print_error "Application health endpoint is not responding"
        send_alert "Application Health Check Failed" "The main application health endpoint is not responding"
        return 1
    fi
    
    # Check API endpoints
    if curl -f -s http://localhost/docs >/dev/null 2>&1; then
        print_success "API documentation is accessible"
    else
        print_warning "API documentation is not accessible"
    fi
    
    return 0
}

# Check database connectivity
check_database() {
    print_status "Checking database connectivity..."
    
    if docker-compose -f $COMPOSE_FILE exec -T postgres pg_isready -U emotion_user -d emotion_recognition >/dev/null 2>&1; then
        print_success "Database is accessible"
    else
        print_error "Database is not accessible"
        send_alert "Database Connection Failed" "PostgreSQL database is not accessible"
        return 1
    fi
    
    return 0
}

# Check Redis connectivity
check_redis() {
    print_status "Checking Redis connectivity..."
    
    if docker-compose -f $COMPOSE_FILE exec -T redis redis-cli ping | grep -q "PONG"; then
        print_success "Redis is accessible"
    else
        print_error "Redis is not accessible"
        send_alert "Redis Connection Failed" "Redis cache is not accessible"
        return 1
    fi
    
    return 0
}

# Check disk space
check_disk_space() {
    print_status "Checking disk space..."
    
    # Check available disk space (warn if < 1GB)
    available_space=$(df / | awk 'NR==2 {print $4}')
    available_gb=$((available_space / 1024 / 1024))
    
    if [ $available_gb -lt 1 ]; then
        print_error "Low disk space: ${available_gb}GB available"
        send_alert "Low Disk Space" "Only ${available_gb}GB disk space remaining"
        return 1
    else
        print_success "Disk space OK: ${available_gb}GB available"
    fi
    
    return 0
}

# Check memory usage
check_memory() {
    print_status "Checking memory usage..."
    
    # Check memory usage (warn if > 90%)
    memory_usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
    
    if [ $memory_usage -gt 90 ]; then
        print_warning "High memory usage: ${memory_usage}%"
        send_alert "High Memory Usage" "Memory usage is at ${memory_usage}%"
    else
        print_success "Memory usage OK: ${memory_usage}%"
    fi
    
    return 0
}

# Main health check
main() {
    print_status "Starting health check for Emotion Recognition Platform"
    
    overall_status=0
    
    # Run all checks
    check_docker_services || overall_status=1
    check_health_endpoints || overall_status=1
    check_database || overall_status=1
    check_redis || overall_status=1
    check_disk_space || overall_status=1
    check_memory
    
    if [ $overall_status -eq 0 ]; then
        print_success "All health checks passed"
    else
        print_error "Some health checks failed"
        send_alert "Health Check Failed" "One or more health checks failed. Please check the logs."
    fi
    
    return $overall_status
}

# Run health check
main "$@"