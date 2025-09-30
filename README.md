# Emotion Recognition Platform

A comprehensive end-to-end emotion recognition platform using deep learning (CNNs) that detects human emotions from images and real-time video streams. The system classifies facial emotions across 7 universally recognized categories: anger, disgust, fear, happiness, sadness, surprise, and neutral.

## 🚀 Features

### Core Functionality
- **Real-time Emotion Detection**: Live emotion recognition from webcam feeds
- **Image Upload Analysis**: Upload and analyze static images
- **Batch Processing**: Process multiple images simultaneously
- **Multi-face Support**: Detect and classify emotions for multiple faces in a single image
- **High Accuracy**: CNN-based model trained on emotion datasets like FER2013

### Advanced Features
- **REST API**: Full API for programmatic access
- **Web Dashboard**: Responsive React-based user interface
- **Statistics & Analytics**: Comprehensive emotion analytics and trends
- **Data Logging**: Persistent storage of predictions and analytics
- **Multiple Detection Methods**: OpenCV, Dlib, and MTCNN face detection
- **Model Training Pipeline**: Complete training infrastructure
- **Privacy & Security**: Anonymization options and secure endpoints

## 🏗️ Architecture

```
emotion-recognition-platform/
├── backend/                 # Python FastAPI backend
│   ├── src/
│   │   ├── models/         # CNN model implementation
│   │   ├── utils/          # Utilities (face detection, data loading, database)
│   │   ├── api/            # FastAPI application
│   │   └── training/       # Model training scripts
│   ├── data/               # Training datasets
│   ├── models/             # Saved model files
│   └── requirements.txt    # Python dependencies
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   └── services/       # API services
│   └── package.json        # Node.js dependencies
└── docs/                   # Documentation
```

## 🛠️ Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Deep Learning**: TensorFlow/Keras
- **Computer Vision**: OpenCV, Dlib, MTCNN
- **Database**: SQLAlchemy with SQLite
- **Image Processing**: PIL, NumPy

### Frontend
- **Framework**: React.js
- **UI Library**: Material-UI (MUI)
- **Charts**: Recharts
- **Camera**: react-webcam
- **File Upload**: react-dropzone

### Machine Learning
- **Model**: Convolutional Neural Network (CNN)
- **Input**: 48x48 grayscale images
- **Output**: 7 emotion categories
- **Training**: Data augmentation, early stopping, model checkpointing

## 🚀 Production Deployment

The platform is now **deployment-ready** with multiple deployment options:

### 🌐 Vercel (Serverless) - Recommended for Quick Demo
```bash
# One-click deployment
```
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/emotion-recognition-platform)

```bash
# Manual deployment
npm install -g vercel
vercel

# Or use deployment script
./scripts/deploy-vercel.sh  # Linux/macOS
scripts\deploy-vercel.bat   # Windows
```

### 🐳 Docker (Full-Featured) - Production Ready
```bash
# Linux/macOS
./scripts/deploy.sh

# Windows
scripts\deploy.bat
```

### ☸️ Kubernetes - Enterprise Scale
```bash
kubectl apply -f k8s-deployment.yaml
```

### 📊 Deployment Comparison

| Feature | Vercel | Docker | Kubernetes |
|---------|--------|---------|------------|
| **Setup Time** | 2 minutes | 10 minutes | 30 minutes |
| **Cost** | Free tier available | Self-hosted | Self-hosted |
| **Scalability** | Auto-scaling | Manual scaling | Auto-scaling |
| **ML Performance** | Limited (cold starts) | Full performance | Full performance |
| **Persistence** | External DB needed | Full persistence | Full persistence |
| **Best For** | Demos, MVPs | Production apps | Enterprise scale |

### Production Features
- **🔒 SSL/TLS encryption** and security headers
- **📊 Monitoring stack** (Prometheus + Grafana)
- **⚖️ Load balancing** with Nginx reverse proxy
- **💾 Automated backups** and disaster recovery
- **🔄 Zero-downtime updates** with rolling deployments
- **📈 Auto-scaling** and performance optimization
- **🛡️ Security hardening** with rate limiting and CORS

See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for Vercel-specific deployment guide.
See [DEPLOYMENT.md](./DEPLOYMENT.md) for comprehensive Docker deployment guide.

---

## 📋 Quick Start

### Prerequisites
- Python 3.8+ 
- Node.js 16+
- npm or yarn
- Git

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd emotion-recognition-platform
   ```

2. **Set up Python environment**
   ```bash
   cd backend
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # Linux/Mac
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the backend server**
   ```bash
   cd src/api
   python main.py
   ```
   
   The API will be available at `http://localhost:8000`

### Frontend Setup

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start the development server**
   ```bash
   npm start
   ```
   
   The web interface will be available at `http://localhost:3000`

### Model Training (Optional)

1. **Prepare dataset**
   - Download FER2013 dataset from Kaggle
   - Place in `backend/data/` directory

2. **Configure training**
   ```bash
   cd backend/src/training
   # Edit config.json for your requirements
   ```

3. **Train the model**
   ```bash
   python train_model.py --config config.json
   ```

## 📊 API Documentation

### Core Endpoints

#### Health Check
```
GET /health
```

#### Predict Emotion (Single Image)
```
POST /predict
Content-Type: multipart/form-data
Body: file (image), detection_method (optional)
```

#### Predict Emotions (Batch)
```
POST /predict/batch
Content-Type: multipart/form-data
Body: files[] (images), detection_method (optional)
```

#### Real-time Prediction
```
POST /predict/base64
Content-Type: application/json
Body: { "image_base64": "...", "detection_method": "opencv" }
```

#### Statistics
```
GET /statistics?days=7&session_id=optional
```

#### Prediction History
```
GET /predictions?limit=50&offset=0&session_id=optional
```

### Response Format
```json
{
  "num_faces": 2,
  "predictions": [
    {
      "emotion": "happy",
      "confidence": 0.95,
      "bbox": [100, 50, 150, 200]
    }
  ],
  "processing_time": 0.15,
  "session_id": "uuid"
}
```

## 🎯 Usage Examples

### Web Interface
1. Navigate to `http://localhost:3000`
2. Choose from:
   - **Live Detection**: Real-time webcam emotion detection
   - **Image Upload**: Upload and analyze single images
   - **Batch Analysis**: Process multiple images
   - **Statistics**: View analytics and trends
   - **History**: Browse past predictions

### API Usage (Python)
```python
import requests

# Upload image for analysis
with open('image.jpg', 'rb') as f:
    response = requests.post(
        'http://localhost:8000/predict',
        files={'file': f},
        params={'detection_method': 'opencv'}
    )
    
result = response.json()
print(f"Detected {result['num_faces']} faces")
for pred in result['predictions']:
    print(f"Emotion: {pred['emotion']} ({pred['confidence']:.2f})")
```

### API Usage (JavaScript)
```javascript
const formData = new FormData();
formData.append('file', imageFile);

fetch('http://localhost:8000/predict', {
    method: 'POST',
    body: formData
})
.then(response => response.json())
.then(data => {
    console.log('Predictions:', data.predictions);
});
```

## 🔧 Configuration

### Backend Configuration
- **Model settings**: Edit `backend/src/training/config.json`
- **API settings**: Environment variables or `backend/src/api/main.py`
- **Database**: SQLite by default, configurable in `backend/src/utils/database.py`

### Frontend Configuration
- **API URL**: Set `REACT_APP_API_URL` environment variable
- **Features**: Enable/disable features in component files

## 📈 Model Training

### Dataset Preparation
1. **FER2013**: Download from Kaggle
2. **Custom Dataset**: Organize in emotion folders
3. **Preprocessing**: Automatic resize, normalization, augmentation

### Training Process
1. **Data Loading**: Automatic dataset loading and splitting
2. **Model Architecture**: CNN with batch normalization and dropout
3. **Training**: Early stopping, learning rate reduction
4. **Evaluation**: Comprehensive metrics and visualizations
5. **Model Saving**: Automatic model checkpointing

### Training Configuration
```json
{
  "dataset": "fer2013",
  "epochs": 50,
  "batch_size": 32,
  "learning_rate": 0.001,
  "data_augmentation": true,
  "balance_dataset": true
}
```

## 🔒 Privacy & Security

### Data Protection
- **Local Processing**: All emotion detection runs locally
- **Optional Logging**: Configurable data retention
- **Anonymization**: Face data can be anonymized
- **Session Management**: Secure session handling

### Security Features
- **CORS Configuration**: Proper cross-origin setup
- **Input Validation**: File type and size validation
- **Error Handling**: Secure error responses
- **Rate Limiting**: API rate limiting (configurable)

## 📊 Performance

### Model Performance
- **Accuracy**: ~70-75% on FER2013 test set
- **Processing Speed**: ~150ms per image (CPU)
- **Real-time**: 5-10 FPS on standard hardware
- **Model Size**: ~10MB compressed

### System Requirements
- **Minimum**: 4GB RAM, dual-core processor
- **Recommended**: 8GB RAM, quad-core processor
- **GPU**: Optional, significant speed improvement
- **Storage**: 1GB for models and dependencies

## 🐛 Troubleshooting

### Common Issues

1. **Model not loading**
   ```bash
   # Download or train a model first
   cd backend/src/training
   python train_model.py --config config.json
   ```

2. **Camera not working**
   - Check browser permissions
   - Ensure HTTPS for production
   - Verify camera device availability

3. **API connection failed**
   - Verify backend is running on port 8000
   - Check firewall settings
   - Confirm API URL in frontend

4. **Low accuracy**
   - Ensure good lighting conditions
   - Use high-quality images
   - Try different detection methods

### Development Issues

1. **Python dependencies**
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

2. **Node.js dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```

3. **CORS issues**
   - Configure CORS in `backend/src/api/main.py`
   - Use proper API URLs

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

### Code Style
- **Python**: PEP 8, Black formatter
- **JavaScript**: ESLint, Prettier
- **Documentation**: Clear docstrings and comments

### Testing
```bash
# Backend tests
cd backend
python -m pytest

# Frontend tests
cd frontend
npm test
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Resources

### Datasets
- [FER2013](https://www.kaggle.com/deadskull7/fer2013) - Facial Expression Recognition 2013
- [CK+](http://www.jeffcohn.net/Resources/) - Extended Cohn-Kanade Dataset
- [AffectNet](http://mohammadmahoor.com/affectnet/) - Large-scale facial expression dataset

### Documentation
- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [React Docs](https://reactjs.org/docs/)
- [TensorFlow Docs](https://www.tensorflow.org/guide)
- [OpenCV Docs](https://docs.opencv.org/)

### Research Papers
- [Facial Expression Recognition using Convolutional Neural Networks](https://arxiv.org/abs/1710.07557)
- [Real-time Facial Emotion Recognition](https://ieeexplore.ieee.org/document/8631462)

## 📞 Support

For support, please:
1. Check the troubleshooting section
2. Search existing issues on GitHub
3. Create a new issue with details
4. Join our community discussions

---

**Built with ❤️ for emotion recognition research and applications**