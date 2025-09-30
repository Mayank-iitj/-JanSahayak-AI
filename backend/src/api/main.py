"""
FastAPI Backend for Emotion Recognition Platform
"""

from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import numpy as np
import cv2
import os
import io
import uuid
import logging
from datetime import datetime
from typing import List, Optional, Dict
import json
import base64
from PIL import Image
import asyncio
import time
import uvicorn
from contextlib import asynccontextmanager

# Import our modules
from src.models.emotion_cnn import EmotionCNN
from src.utils.face_detection import EmotionProcessor
from src.utils.database import DatabaseManager
from src.config import get_settings, PRODUCTION_CONFIG
from pydantic import BaseModel

# Get settings
settings = get_settings()

# Configure logging
if settings.environment == "production":
    import logging.config
    logging.config.dictConfig(PRODUCTION_CONFIG["log_config"])

logger = logging.getLogger(__name__)

# Global variables
emotion_model = None
emotion_processor = None
db_manager = None

# Security
security = HTTPBearer(auto_error=False)

# Rate limiting
class RateLimiter:
    def __init__(self):
        self.requests = {}
    
    async def check_rate_limit(self, client_ip: str) -> bool:
        """Simple rate limiting implementation"""
        current_time = time.time()
        window = 60  # 1 minute window
        max_requests = settings.rate_limit_per_minute
        
        if client_ip not in self.requests:
            self.requests[client_ip] = []
        
        # Clean old requests
        self.requests[client_ip] = [
            req_time for req_time in self.requests[client_ip]
            if current_time - req_time < window
        ]
        
        if len(self.requests[client_ip]) >= max_requests:
            return False
        
        self.requests[client_ip].append(current_time)
        return True

rate_limiter = RateLimiter()

async def verify_rate_limit(request: Request):
    """Rate limiting dependency"""
    if settings.environment == "production":
        client_ip = request.client.host
        if not await rate_limiter.check_rate_limit(client_ip):
            raise HTTPException(status_code=429, detail="Rate limit exceeded")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan management"""
    # Startup
    logger.info("Starting Emotion Recognition API...")
    await startup_event()
    yield
    # Shutdown
    logger.info("Shutting down Emotion Recognition API...")
    await shutdown_event()

# Initialize FastAPI app
app = FastAPI(
    title=settings.app_name,
    description="Production-ready API for real-time emotion recognition from images and video streams",
    version=settings.app_version,
    debug=settings.debug,
    lifespan=lifespan
)

# Security middleware
if settings.environment == "production":
    # Add trusted host middleware
    allowed_hosts = settings.allowed_origins
    if allowed_hosts and allowed_hosts != ["*"]:
        app.add_middleware(
            TrustedHostMiddleware,
            allowed_hosts=[host.replace("https://", "").replace("http://", "") for host in allowed_hosts]
        )

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=settings.allowed_methods,
    allow_headers=settings.allowed_headers,
)

# Global variables
emotion_model = None
emotion_processor = None
db_manager = None

# Pydantic models for API
class EmotionPrediction(BaseModel):
    emotion: str
    confidence: float
    bbox: List[int]


class EmotionResponse(BaseModel):
    num_faces: int
    predictions: List[EmotionPrediction]
    processing_time: float
    session_id: str


class BatchEmotionResponse(BaseModel):
    total_images: int
    results: List[EmotionResponse]
    average_processing_time: float


class StatisticsResponse(BaseModel):
    total_predictions: int
    emotion_distribution: Dict[str, int]
    average_confidence: float
    daily_stats: List[Dict]


@app.on_event("startup")
async def startup_event():
    """
    Initialize models and database on startup
    """
    global emotion_model, emotion_processor, db_manager
    
    print("Initializing Emotion Recognition API...")
    
    # Initialize database
    db_manager = DatabaseManager()
    
    # Initialize emotion processor
    emotion_processor = EmotionProcessor(detection_method='opencv')
    
    # Load pre-trained model
    model_path = os.path.join("models", "latest_model.h5")
    if os.path.exists(model_path):
        emotion_model = EmotionCNN()
        emotion_model.load_model(model_path)
        print(f"Loaded model from {model_path}")
    else:
        emotion_model = EmotionCNN()
        emotion_model.build_model()
        emotion_model.compile_model()
        print("No pre-trained model found. Using untrained model.")
    
    print("API initialization completed!")


@app.on_event("shutdown")
async def shutdown_event():
    """
    Cleanup on shutdown
    """
    global db_manager
    if db_manager:
        db_manager.close()


def process_image_data(image_data: bytes) -> np.ndarray:
    """
    Convert uploaded image data to OpenCV format
    """
    # Convert bytes to PIL Image
    image = Image.open(io.BytesIO(image_data))
    
    # Convert to RGB if necessary
    if image.mode != 'RGB':
        image = image.convert('RGB')
    
    # Convert to numpy array
    image_array = np.array(image)
    
    # Convert RGB to BGR for OpenCV
    image_bgr = cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)
    
    return image_bgr


def create_session_id() -> str:
    """
    Generate unique session ID
    """
    return str(uuid.uuid4())


@app.get("/")
async def root():
    """
    API health check
    """
    return {
        "message": "Emotion Recognition API",
        "status": "active",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/health")
async def health_check():
    """
    Detailed health check
    """
    global emotion_model, emotion_processor, db_manager
    
    return {
        "status": "healthy",
        "model_loaded": emotion_model is not None,
        "processor_initialized": emotion_processor is not None,
        "database_connected": db_manager is not None,
        "timestamp": datetime.now().isoformat()
    }


@app.post("/predict", response_model=EmotionResponse)
async def predict_emotion(
    file: UploadFile = File(...),
    session_id: Optional[str] = None,
    detection_method: Optional[str] = "opencv"
):
    """
    Predict emotions from uploaded image
    """
    start_time = time.time()
    
    if session_id is None:
        session_id = create_session_id()
    
    try:
        # Read image data
        image_data = await file.read()
        image = process_image_data(image_data)
        
        # Process image to detect faces
        detections = emotion_processor.process_image(image)
        
        if not detections:
            return EmotionResponse(
                num_faces=0,
                predictions=[],
                processing_time=time.time() - start_time,
                session_id=session_id
            )
        
        # Extract face images for prediction
        face_images = [det['face_image'] for det in detections]
        face_batch = np.array(face_images)
        
        # Predict emotions
        emotion_results = emotion_model.predict_emotions_batch(face_batch)
        
        # Prepare response
        predictions = []
        emotions_list = []
        confidences_list = []
        
        for i, (detection, (emotion, confidence)) in enumerate(zip(detections, emotion_results)):
            bbox = list(detection['bbox'])
            predictions.append(EmotionPrediction(
                emotion=emotion,
                confidence=confidence,
                bbox=bbox
            ))
            emotions_list.append(emotion)
            confidences_list.append(confidence)
        
        processing_time = time.time() - start_time
        
        # Save to database
        prediction_data = {
            'num_faces': len(detections),
            'emotions': emotions_list,
            'confidence_scores': confidences_list,
            'face_boxes': [det['bbox'] for det in detections],
            'detection_method': detection_method,
            'processing_time': processing_time,
            'source_type': 'upload',
            'session_id': session_id
        }
        
        db_manager.save_prediction(prediction_data)
        db_manager.update_daily_statistics(emotions_list, confidences_list, session_id)
        
        return EmotionResponse(
            num_faces=len(detections),
            predictions=predictions,
            processing_time=processing_time,
            session_id=session_id
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")


@app.post("/predict/batch", response_model=BatchEmotionResponse)
async def predict_emotions_batch(
    files: List[UploadFile] = File(...),
    session_id: Optional[str] = None,
    detection_method: Optional[str] = "opencv"
):
    """
    Predict emotions from multiple uploaded images
    """
    start_time = time.time()
    
    if session_id is None:
        session_id = create_session_id()
    
    results = []
    
    try:
        for file in files:
            # Process each image
            image_data = await file.read()
            image = process_image_data(image_data)
            
            # Detect faces and predict emotions
            detections = emotion_processor.process_image(image)
            
            if detections:
                face_images = [det['face_image'] for det in detections]
                face_batch = np.array(face_images)
                emotion_results = emotion_model.predict_emotions_batch(face_batch)
                
                predictions = []
                emotions_list = []
                confidences_list = []
                
                for detection, (emotion, confidence) in zip(detections, emotion_results):
                    predictions.append(EmotionPrediction(
                        emotion=emotion,
                        confidence=confidence,
                        bbox=list(detection['bbox'])
                    ))
                    emotions_list.append(emotion)
                    confidences_list.append(confidence)
                
                # Save to database
                prediction_data = {
                    'num_faces': len(detections),
                    'emotions': emotions_list,
                    'confidence_scores': confidences_list,
                    'face_boxes': [det['bbox'] for det in detections],
                    'detection_method': detection_method,
                    'processing_time': time.time() - start_time,
                    'source_type': 'batch_upload',
                    'session_id': session_id
                }
                
                db_manager.save_prediction(prediction_data)
                db_manager.update_daily_statistics(emotions_list, confidences_list, session_id)
            else:
                predictions = []
            
            results.append(EmotionResponse(
                num_faces=len(detections) if detections else 0,
                predictions=predictions,
                processing_time=time.time() - start_time,
                session_id=session_id
            ))
        
        total_processing_time = time.time() - start_time
        average_processing_time = total_processing_time / len(files) if files else 0
        
        return BatchEmotionResponse(
            total_images=len(files),
            results=results,
            average_processing_time=average_processing_time
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing batch: {str(e)}")


@app.post("/predict/base64")
async def predict_emotion_base64(
    image_base64: str,
    session_id: Optional[str] = None,
    detection_method: Optional[str] = "opencv"
):
    """
    Predict emotions from base64 encoded image (for webcam/real-time)
    """
    start_time = time.time()
    
    if session_id is None:
        session_id = create_session_id()
    
    try:
        # Decode base64 image
        image_data = base64.b64decode(image_base64)
        image = process_image_data(image_data)
        
        # Process image
        detections = emotion_processor.process_image(image)
        
        if not detections:
            return {
                "num_faces": 0,
                "predictions": [],
                "processing_time": time.time() - start_time,
                "session_id": session_id
            }
        
        # Predict emotions
        face_images = [det['face_image'] for det in detections]
        face_batch = np.array(face_images)
        emotion_results = emotion_model.predict_emotions_batch(face_batch)
        
        # Prepare response
        predictions = []
        emotions_list = []
        confidences_list = []
        
        for detection, (emotion, confidence) in zip(detections, emotion_results):
            predictions.append({
                "emotion": emotion,
                "confidence": confidence,
                "bbox": list(detection['bbox'])
            })
            emotions_list.append(emotion)
            confidences_list.append(confidence)
        
        processing_time = time.time() - start_time
        
        # Save to database (async for real-time performance)
        prediction_data = {
            'num_faces': len(detections),
            'emotions': emotions_list,
            'confidence_scores': confidences_list,
            'face_boxes': [det['bbox'] for det in detections],
            'detection_method': detection_method,
            'processing_time': processing_time,
            'source_type': 'webcam',
            'session_id': session_id
        }
        
        # Use background task for database operations
        background_tasks = BackgroundTasks()
        background_tasks.add_task(save_prediction_background, prediction_data, emotions_list, confidences_list, session_id)
        
        return {
            "num_faces": len(detections),
            "predictions": predictions,
            "processing_time": processing_time,
            "session_id": session_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing base64 image: {str(e)}")


def save_prediction_background(prediction_data: dict, emotions_list: list, confidences_list: list, session_id: str):
    """
    Background task to save prediction data
    """
    try:
        db_manager.save_prediction(prediction_data)
        db_manager.update_daily_statistics(emotions_list, confidences_list, session_id)
    except Exception as e:
        print(f"Error saving prediction data: {e}")


@app.get("/statistics", response_model=StatisticsResponse)
async def get_statistics(days: int = 7, session_id: Optional[str] = None):
    """
    Get emotion recognition statistics
    """
    try:
        # Get recent predictions
        predictions = db_manager.get_predictions(limit=1000, session_id=session_id)
        
        # Calculate statistics
        total_predictions = len(predictions)
        emotion_counts = {}
        confidence_sum = 0
        confidence_count = 0
        
        for pred in predictions:
            emotions = json.loads(pred.emotions)
            confidences = json.loads(pred.confidence_scores)
            
            for emotion in emotions:
                emotion_counts[emotion] = emotion_counts.get(emotion, 0) + 1
            
            confidence_sum += sum(confidences)
            confidence_count += len(confidences)
        
        average_confidence = confidence_sum / confidence_count if confidence_count > 0 else 0
        
        # Get daily statistics
        daily_stats = db_manager.get_statistics(days=days)
        daily_stats_list = [stat.to_dict() for stat in daily_stats]
        
        return StatisticsResponse(
            total_predictions=total_predictions,
            emotion_distribution=emotion_counts,
            average_confidence=average_confidence,
            daily_stats=daily_stats_list
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting statistics: {str(e)}")


@app.get("/predictions")
async def get_predictions(
    limit: int = 50,
    offset: int = 0,
    session_id: Optional[str] = None
):
    """
    Get prediction history
    """
    try:
        predictions = db_manager.get_predictions(limit=limit, offset=offset, session_id=session_id)
        return [pred.to_dict() for pred in predictions]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting predictions: {str(e)}")


@app.get("/predictions/{prediction_id}")
async def get_prediction(prediction_id: int):
    """
    Get specific prediction by ID
    """
    try:
        prediction = db_manager.get_prediction_by_id(prediction_id)
        if prediction is None:
            raise HTTPException(status_code=404, detail="Prediction not found")
        return prediction.to_dict()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting prediction: {str(e)}")


@app.post("/session")
async def create_session(
    user_agent: Optional[str] = None,
    ip_address: Optional[str] = None
):
    """
    Create a new session
    """
    session_id = create_session_id()
    
    try:
        session = db_manager.create_session(
            session_id=session_id,
            user_agent=user_agent,
            ip_address=ip_address
        )
        return {
            "session_id": session_id,
            "created_at": session.start_time.isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating session: {str(e)}")


@app.get("/model/info")
async def get_model_info():
    """
    Get information about the loaded model
    """
    global emotion_model
    
    if emotion_model is None:
        raise HTTPException(status_code=500, detail="No model loaded")
    
    try:
        return {
            "model_type": "EmotionCNN",
            "input_shape": emotion_model.input_shape,
            "num_classes": emotion_model.num_classes,
            "emotion_labels": emotion_model.emotion_labels,
            "model_loaded": emotion_model.model is not None,
            "parameters": emotion_model.model.count_params() if emotion_model.model else 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting model info: {str(e)}")


# Mount static files (for serving web interface)
app.mount("/static", StaticFiles(directory="static", html=True), name="static")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)