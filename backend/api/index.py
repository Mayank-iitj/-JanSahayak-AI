"""
Vercel-optimized FastAPI application
Serverless deployment configuration
"""

from fastapi import FastAPI, File, UploadFile, HTTPException, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import numpy as np
import cv2
import os
import io
import uuid
from datetime import datetime
from typing import List, Optional, Dict
import json
import base64
from PIL import Image
import asyncio
import time
import logging

# Vercel-specific imports
from pydantic import BaseModel
import sqlite3

# Configure logging for Vercel
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app for Vercel
app = FastAPI(
    title="Emotion Recognition API",
    description="Serverless API for emotion recognition from images",
    version="1.0.0"
)

# CORS configuration for Vercel
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for your domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Vercel-compatible emotion recognition (simplified)
EMOTIONS = ['angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral']

class PredictionRequest(BaseModel):
    image: str  # base64 encoded image
    
class PredictionResponse(BaseModel):
    success: bool
    emotion: str
    confidence: float
    all_emotions: Dict[str, float]
    processing_time: float

class BatchPredictionResponse(BaseModel):
    success: bool
    predictions: List[Dict]
    total_images: int
    processing_time: float

# Simple in-memory storage for Vercel (no persistent database)
predictions_store = []

def detect_faces_simple(image_array):
    """Simplified face detection for Vercel"""
    try:
        # Convert to grayscale
        gray = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
        
        # Simple face detection using Haar cascades
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        faces = face_cascade.detectMultiScale(gray, 1.1, 4)
        
        if len(faces) > 0:
            # Return first face found
            x, y, w, h = faces[0]
            return gray[y:y+h, x:x+w]
        return None
    except Exception as e:
        logger.error(f"Face detection error: {e}")
        return None

def predict_emotion_simple(face_image):
    """Simplified emotion prediction for Vercel demo"""
    try:
        if face_image is None:
            return None
            
        # Resize face image
        face_resized = cv2.resize(face_image, (48, 48))
        
        # Simple mock prediction (replace with actual model in production)
        # This is a demo implementation - you would load your trained model here
        mock_predictions = np.random.dirichlet(np.ones(7), size=1)[0]
        
        emotion_scores = {emotion: float(score) for emotion, score in zip(EMOTIONS, mock_predictions)}
        predicted_emotion = max(emotion_scores, key=emotion_scores.get)
        confidence = emotion_scores[predicted_emotion]
        
        return {
            'emotion': predicted_emotion,
            'confidence': confidence,
            'all_emotions': emotion_scores
        }
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return None

def decode_base64_image(base64_string):
    """Decode base64 image string"""
    try:
        # Remove data URL prefix if present
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        
        # Decode base64
        image_data = base64.b64decode(base64_string)
        
        # Convert to PIL Image
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Convert to numpy array
        image_array = np.array(image)
        
        return image_array
    except Exception as e:
        logger.error(f"Image decode error: {e}")
        return None

@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Emotion Recognition API", "status": "running", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    """Health check endpoint for Vercel"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/api/predict", response_model=PredictionResponse)
async def predict_emotion(request: PredictionRequest):
    """Predict emotion from base64 encoded image"""
    start_time = time.time()
    
    try:
        # Decode image
        image_array = decode_base64_image(request.image)
        if image_array is None:
            raise HTTPException(status_code=400, detail="Invalid image data")
        
        # Detect face
        face_image = detect_faces_simple(image_array)
        if face_image is None:
            raise HTTPException(status_code=400, detail="No face detected in image")
        
        # Predict emotion
        prediction = predict_emotion_simple(face_image)
        if prediction is None:
            raise HTTPException(status_code=500, detail="Emotion prediction failed")
        
        processing_time = time.time() - start_time
        
        # Store prediction (in-memory for Vercel)
        prediction_record = {
            'id': str(uuid.uuid4()),
            'emotion': prediction['emotion'],
            'confidence': prediction['confidence'],
            'timestamp': datetime.now().isoformat(),
            'processing_time': processing_time
        }
        predictions_store.append(prediction_record)
        
        # Keep only last 100 predictions to avoid memory issues
        if len(predictions_store) > 100:
            predictions_store.pop(0)
        
        return PredictionResponse(
            success=True,
            emotion=prediction['emotion'],
            confidence=prediction['confidence'],
            all_emotions=prediction['all_emotions'],
            processing_time=processing_time
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/api/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch(images: List[str]):
    """Predict emotions for multiple images"""
    start_time = time.time()
    
    try:
        predictions = []
        
        for i, image_b64 in enumerate(images):
            try:
                # Decode image
                image_array = decode_base64_image(image_b64)
                if image_array is None:
                    predictions.append({
                        'index': i,
                        'success': False,
                        'error': 'Invalid image data'
                    })
                    continue
                
                # Detect face
                face_image = detect_faces_simple(image_array)
                if face_image is None:
                    predictions.append({
                        'index': i,
                        'success': False,
                        'error': 'No face detected'
                    })
                    continue
                
                # Predict emotion
                prediction = predict_emotion_simple(face_image)
                if prediction is None:
                    predictions.append({
                        'index': i,
                        'success': False,
                        'error': 'Prediction failed'
                    })
                    continue
                
                predictions.append({
                    'index': i,
                    'success': True,
                    'emotion': prediction['emotion'],
                    'confidence': prediction['confidence'],
                    'all_emotions': prediction['all_emotions']
                })
                
            except Exception as e:
                predictions.append({
                    'index': i,
                    'success': False,
                    'error': str(e)
                })
        
        processing_time = time.time() - start_time
        
        return BatchPredictionResponse(
            success=True,
            predictions=predictions,
            total_images=len(images),
            processing_time=processing_time
        )
        
    except Exception as e:
        logger.error(f"Batch prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/statistics")
async def get_statistics():
    """Get prediction statistics"""
    try:
        if not predictions_store:
            return {
                'total_predictions': 0,
                'emotion_distribution': {},
                'average_confidence': 0,
                'recent_predictions': []
            }
        
        # Calculate statistics
        total_predictions = len(predictions_store)
        emotions = [p['emotion'] for p in predictions_store]
        confidences = [p['confidence'] for p in predictions_store]
        
        # Emotion distribution
        emotion_distribution = {}
        for emotion in EMOTIONS:
            emotion_distribution[emotion] = emotions.count(emotion)
        
        # Average confidence
        average_confidence = sum(confidences) / len(confidences) if confidences else 0
        
        # Recent predictions (last 10)
        recent_predictions = predictions_store[-10:] if len(predictions_store) >= 10 else predictions_store
        
        return {
            'total_predictions': total_predictions,
            'emotion_distribution': emotion_distribution,
            'average_confidence': average_confidence,
            'recent_predictions': recent_predictions
        }
        
    except Exception as e:
        logger.error(f"Statistics error: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/emotions")
async def get_emotions():
    """Get list of supported emotions"""
    return {
        'emotions': EMOTIONS,
        'total_count': len(EMOTIONS)
    }

# Vercel serverless function handler
def handler(request, context=None):
    """Vercel serverless function handler"""
    return app

# Export app for Vercel
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)