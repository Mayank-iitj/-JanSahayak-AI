#!/bin/bash

# Emotion Recognition Platform - Development Server Startup Script

echo "🚀 Starting Emotion Recognition Platform"
echo "========================================"

# Color codes for output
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

# Check if we're in the correct directory
if [ ! -f "README.md" ] || [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
print_status "Checking prerequisites..."

# Check Python
if command_exists python3; then
    PYTHON_VERSION=$(python3 --version 2>&1 | cut -d' ' -f2)
    print_success "Python found: $PYTHON_VERSION"
    PYTHON_CMD="python3"
elif command_exists python; then
    PYTHON_VERSION=$(python --version 2>&1 | cut -d' ' -f2)
    print_success "Python found: $PYTHON_VERSION"
    PYTHON_CMD="python"
else
    print_error "Python not found! Please install Python 3.8+"
    exit 1
fi

# Check Node.js
if command_exists node; then
    NODE_VERSION=$(node --version)
    print_success "Node.js found: $NODE_VERSION"
else
    print_error "Node.js not found! Please install Node.js 16+"
    exit 1
fi

# Check npm
if command_exists npm; then
    NPM_VERSION=$(npm --version)
    print_success "npm found: $NPM_VERSION"
else
    print_error "npm not found! Please install npm"
    exit 1
fi

# Function to start backend
start_backend() {
    print_status "Starting backend server..."
    
    cd backend
    
    # Check if virtual environment exists
    if [ -d "venv" ]; then
        print_status "Activating Python virtual environment..."
        source venv/bin/activate
    else
        print_warning "Virtual environment not found. Using system Python."
    fi
    
    # Check if dependencies are installed
    if [ ! -f "requirements.txt" ]; then
        print_error "requirements.txt not found!"
        cd ..
        return 1
    fi
    
    # Install dependencies if needed
    pip install -r requirements.txt > /dev/null 2>&1
    
    # Start the API server
    cd src/api
    print_status "Backend server starting on http://localhost:8000"
    $PYTHON_CMD main.py &
    BACKEND_PID=$!
    
    cd ../../..
    return 0
}

# Function to start frontend
start_frontend() {
    print_status "Starting frontend server..."
    
    cd frontend
    
    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        print_status "Installing frontend dependencies..."
        npm install
    fi
    
    # Start the React development server
    print_status "Frontend server starting on http://localhost:3000"
    npm start &
    FRONTEND_PID=$!
    
    cd ..
    return 0
}

# Function to cleanup on exit
cleanup() {
    print_status "Shutting down servers..."
    
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null
        print_success "Backend server stopped"
    fi
    
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null
        print_success "Frontend server stopped"
    fi
    
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Parse command line arguments
BACKEND_ONLY=false
FRONTEND_ONLY=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --backend-only)
            BACKEND_ONLY=true
            shift
            ;;
        --frontend-only)
            FRONTEND_ONLY=true
            shift
            ;;
        -h|--help)
            echo "Usage: $0 [options]"
            echo "Options:"
            echo "  --backend-only   Start only the backend server"
            echo "  --frontend-only  Start only the frontend server"
            echo "  -h, --help       Show this help message"
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            echo "Use -h or --help for usage information"
            exit 1
            ;;
    esac
done

# Start servers based on arguments
if [ "$BACKEND_ONLY" = true ]; then
    start_backend
    if [ $? -eq 0 ]; then
        print_success "Backend server is running on http://localhost:8000"
        print_status "Press Ctrl+C to stop the server"
        wait $BACKEND_PID
    fi
elif [ "$FRONTEND_ONLY" = true ]; then
    start_frontend
    if [ $? -eq 0 ]; then
        print_success "Frontend server is running on http://localhost:3000"
        print_status "Press Ctrl+C to stop the server"
        wait $FRONTEND_PID
    fi
else
    # Start both servers
    start_backend
    if [ $? -eq 0 ]; then
        sleep 3  # Give backend time to start
        start_frontend
        
        if [ $? -eq 0 ]; then
            print_success "✅ Both servers are running!"
            echo ""
            echo "📊 Backend API: http://localhost:8000"
            echo "🌐 Frontend UI: http://localhost:3000"
            echo "📚 API Docs: http://localhost:8000/docs"
            echo ""
            print_status "Press Ctrl+C to stop both servers"
            
            # Wait for either process to exit
            wait
        else
            print_error "Failed to start frontend server"
            cleanup
        fi
    else
        print_error "Failed to start backend server"
        exit 1
    fi
fi