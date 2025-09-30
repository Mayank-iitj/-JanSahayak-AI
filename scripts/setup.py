#!/usr/bin/env python3
"""
Setup script for Emotion Recognition Platform
"""

import os
import sys
import subprocess
import argparse
from pathlib import Path


def run_command(command, cwd=None, check=True):
    """Run a command and handle errors"""
    print(f"Running: {command}")
    try:
        result = subprocess.run(
            command,
            shell=True,
            cwd=cwd,
            check=check,
            capture_output=True,
            text=True
        )
        if result.stdout:
            print(result.stdout)
        return result
    except subprocess.CalledProcessError as e:
        print(f"Error running command: {command}")
        print(f"Error output: {e.stderr}")
        if check:
            sys.exit(1)
        return e


def setup_python_environment():
    """Set up Python virtual environment and install dependencies"""
    print("\n=== Setting up Python Environment ===")
    
    backend_dir = Path("backend")
    venv_dir = backend_dir / "venv"
    
    # Create virtual environment
    if not venv_dir.exists():
        print("Creating Python virtual environment...")
        run_command(f"python -m venv {venv_dir}")
    
    # Determine activation script
    if sys.platform == "win32":
        activate_script = venv_dir / "Scripts" / "activate"
        python_exe = venv_dir / "Scripts" / "python.exe"
        pip_exe = venv_dir / "Scripts" / "pip.exe"
    else:
        activate_script = venv_dir / "bin" / "activate"
        python_exe = venv_dir / "bin" / "python"
        pip_exe = venv_dir / "bin" / "pip"
    
    # Install dependencies
    print("Installing Python dependencies...")
    requirements_file = backend_dir / "requirements.txt"
    
    if requirements_file.exists():
        run_command(f"{pip_exe} install --upgrade pip")
        run_command(f"{pip_exe} install -r {requirements_file}")
    else:
        print("Warning: requirements.txt not found!")
    
    return str(python_exe), str(activate_script)


def setup_node_environment():
    """Set up Node.js environment and install dependencies"""
    print("\n=== Setting up Node.js Environment ===")
    
    frontend_dir = Path("frontend")
    
    # Check if Node.js is installed
    try:
        result = run_command("node --version", check=False)
        if result.returncode != 0:
            print("Error: Node.js is not installed!")
            print("Please install Node.js from https://nodejs.org/")
            return False
    except FileNotFoundError:
        print("Error: Node.js is not installed!")
        print("Please install Node.js from https://nodejs.org/")
        return False
    
    # Install dependencies
    if (frontend_dir / "package.json").exists():
        print("Installing Node.js dependencies...")
        run_command("npm install", cwd=frontend_dir)
    else:
        print("Warning: package.json not found!")
    
    return True


def create_directories():
    """Create necessary directories"""
    print("\n=== Creating Directories ===")
    
    directories = [
        "backend/data",
        "backend/models",
        "backend/results",
        "frontend/build",
        "docs"
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
        print(f"Created directory: {directory}")


def download_sample_model():
    """Download or create a sample model"""
    print("\n=== Setting up Model ===")
    
    model_dir = Path("backend/models")
    model_file = model_dir / "latest_model.h5"
    
    if not model_file.exists():
        print("No pre-trained model found.")
        print("You can either:")
        print("1. Train a new model using: python backend/src/training/train_model.py --config backend/src/training/config.json")
        print("2. Download a pre-trained model and place it in backend/models/latest_model.h5")
        
        # Create a placeholder model info file
        model_info = model_dir / "model_info.txt"
        with open(model_info, 'w') as f:
            f.write("Model Information:\n")
            f.write("- Place your trained model as 'latest_model.h5' in this directory\n")
            f.write("- Supported format: Keras/TensorFlow .h5 file\n")
            f.write("- Expected input shape: (None, 48, 48, 1)\n")
            f.write("- Expected output: 7 emotion classes\n")


def create_sample_config():
    """Create sample configuration files"""
    print("\n=== Creating Configuration Files ===")
    
    # Create .env file for frontend
    frontend_env = Path("frontend/.env")
    if not frontend_env.exists():
        with open(frontend_env, 'w') as f:
            f.write("REACT_APP_API_URL=http://localhost:8000\n")
            f.write("REACT_APP_APP_NAME=Emotion Recognition Platform\n")
        print("Created frontend/.env")
    
    # Create database directory
    db_dir = Path("backend/data/database")
    db_dir.mkdir(parents=True, exist_ok=True)


def print_next_steps(python_exe, activate_script):
    """Print next steps for the user"""
    print("\n" + "="*60)
    print("🎉 SETUP COMPLETE!")
    print("="*60)
    
    print("\n📋 Next Steps:")
    print("\n1. Activate Python environment:")
    if sys.platform == "win32":
        print(f"   {activate_script}")
    else:
        print(f"   source {activate_script}")
    
    print("\n2. Start the backend server:")
    print("   cd backend/src/api")
    print("   python main.py")
    print("   (Backend will run on http://localhost:8000)")
    
    print("\n3. Start the frontend (in a new terminal):")
    print("   cd frontend")
    print("   npm start")
    print("   (Frontend will run on http://localhost:3000)")
    
    print("\n4. Optional - Train a model:")
    print("   cd backend/src/training")
    print("   python train_model.py --config config.json")
    
    print("\n📚 Documentation:")
    print("   - API docs: http://localhost:8000/docs (when backend is running)")
    print("   - README: ./README.md")
    print("   - Training guide: ./docs/training.md")
    
    print("\n🔧 Troubleshooting:")
    print("   - Check the README.md for common issues")
    print("   - Ensure Python 3.8+ and Node.js 16+ are installed")
    print("   - Verify all dependencies installed correctly")


def main():
    """Main setup function"""
    parser = argparse.ArgumentParser(description="Setup Emotion Recognition Platform")
    parser.add_argument("--skip-python", action="store_true", help="Skip Python environment setup")
    parser.add_argument("--skip-node", action="store_true", help="Skip Node.js environment setup")
    parser.add_argument("--skip-model", action="store_true", help="Skip model setup")
    
    args = parser.parse_args()
    
    print("🚀 Emotion Recognition Platform Setup")
    print("=====================================")
    
    # Check Python version
    if sys.version_info < (3, 8):
        print("Error: Python 3.8 or higher is required!")
        sys.exit(1)
    
    # Create directories
    create_directories()
    
    # Setup Python environment
    python_exe = sys.executable
    activate_script = "N/A"
    
    if not args.skip_python:
        python_exe, activate_script = setup_python_environment()
    
    # Setup Node.js environment
    if not args.skip_node:
        setup_node_environment()
    
    # Setup model
    if not args.skip_model:
        download_sample_model()
    
    # Create configuration files
    create_sample_config()
    
    # Print next steps
    print_next_steps(python_exe, activate_script)


if __name__ == "__main__":
    main()