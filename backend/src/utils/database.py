"""
Database Models for Emotion Recognition Platform
"""

from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, Boolean, LargeBinary
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.sql import func
from datetime import datetime
from typing import Optional, List, Dict
import json
import os

Base = declarative_base()


class EmotionPrediction(Base):
    """
    Store emotion prediction results
    """
    __tablename__ = "emotion_predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=func.now(), nullable=False)
    image_path = Column(String, nullable=True)
    image_data = Column(LargeBinary, nullable=True)  # For storing actual image data
    
    # Face detection results
    num_faces = Column(Integer, default=0)
    face_boxes = Column(Text, nullable=True)  # JSON string of bounding boxes
    
    # Emotion predictions
    emotions = Column(Text, nullable=False)  # JSON string of emotion predictions
    confidence_scores = Column(Text, nullable=False)  # JSON string of confidence scores
    
    # Processing metadata
    detection_method = Column(String, default="opencv")
    model_version = Column(String, nullable=True)
    processing_time = Column(Float, nullable=True)  # In seconds
    
    # Source information
    source_type = Column(String, default="upload")  # "upload", "webcam", "video", "api"
    session_id = Column(String, nullable=True)
    user_id = Column(String, nullable=True)
    
    def to_dict(self) -> Dict:
        """
        Convert to dictionary for API responses
        """
        return {
            'id': self.id,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'image_path': self.image_path,
            'num_faces': self.num_faces,
            'face_boxes': json.loads(self.face_boxes) if self.face_boxes else [],
            'emotions': json.loads(self.emotions) if self.emotions else [],
            'confidence_scores': json.loads(self.confidence_scores) if self.confidence_scores else [],
            'detection_method': self.detection_method,
            'model_version': self.model_version,
            'processing_time': self.processing_time,
            'source_type': self.source_type,
            'session_id': self.session_id,
            'user_id': self.user_id
        }


class EmotionStatistics(Base):
    """
    Store aggregated emotion statistics
    """
    __tablename__ = "emotion_statistics"
    
    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, default=func.now(), nullable=False)
    
    # Daily emotion counts
    angry_count = Column(Integer, default=0)
    disgust_count = Column(Integer, default=0)
    fear_count = Column(Integer, default=0)
    happy_count = Column(Integer, default=0)
    sad_count = Column(Integer, default=0)
    surprise_count = Column(Integer, default=0)
    neutral_count = Column(Integer, default=0)
    
    # Daily averages
    avg_confidence = Column(Float, default=0.0)
    total_predictions = Column(Integer, default=0)
    total_faces = Column(Integer, default=0)
    
    # Session information
    session_id = Column(String, nullable=True)
    user_id = Column(String, nullable=True)
    
    def to_dict(self) -> Dict:
        """
        Convert to dictionary for API responses
        """
        return {
            'id': self.id,
            'date': self.date.isoformat() if self.date else None,
            'emotion_counts': {
                'angry': self.angry_count,
                'disgust': self.disgust_count,
                'fear': self.fear_count,
                'happy': self.happy_count,
                'sad': self.sad_count,
                'surprise': self.surprise_count,
                'neutral': self.neutral_count
            },
            'avg_confidence': self.avg_confidence,
            'total_predictions': self.total_predictions,
            'total_faces': self.total_faces,
            'session_id': self.session_id,
            'user_id': self.user_id
        }


class ModelTraining(Base):
    """
    Track model training sessions and metrics
    """
    __tablename__ = "model_training"
    
    id = Column(Integer, primary_key=True, index=True)
    start_time = Column(DateTime, default=func.now(), nullable=False)
    end_time = Column(DateTime, nullable=True)
    
    # Model configuration
    model_name = Column(String, nullable=False)
    model_architecture = Column(Text, nullable=True)  # JSON string
    hyperparameters = Column(Text, nullable=True)  # JSON string
    
    # Dataset information
    dataset_name = Column(String, nullable=True)
    train_samples = Column(Integer, nullable=True)
    val_samples = Column(Integer, nullable=True)
    test_samples = Column(Integer, nullable=True)
    
    # Training metrics
    epochs_completed = Column(Integer, default=0)
    best_accuracy = Column(Float, default=0.0)
    best_val_accuracy = Column(Float, default=0.0)
    final_loss = Column(Float, nullable=True)
    final_val_loss = Column(Float, nullable=True)
    
    # Training history
    training_history = Column(Text, nullable=True)  # JSON string of metrics
    
    # Model files
    model_path = Column(String, nullable=True)
    weights_path = Column(String, nullable=True)
    
    # Status
    status = Column(String, default="running")  # "running", "completed", "failed", "stopped"
    notes = Column(Text, nullable=True)
    
    def to_dict(self) -> Dict:
        """
        Convert to dictionary for API responses
        """
        return {
            'id': self.id,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'model_name': self.model_name,
            'model_architecture': json.loads(self.model_architecture) if self.model_architecture else None,
            'hyperparameters': json.loads(self.hyperparameters) if self.hyperparameters else None,
            'dataset_name': self.dataset_name,
            'train_samples': self.train_samples,
            'val_samples': self.val_samples,
            'test_samples': self.test_samples,
            'epochs_completed': self.epochs_completed,
            'best_accuracy': self.best_accuracy,
            'best_val_accuracy': self.best_val_accuracy,
            'final_loss': self.final_loss,
            'final_val_loss': self.final_val_loss,
            'training_history': json.loads(self.training_history) if self.training_history else None,
            'model_path': self.model_path,
            'weights_path': self.weights_path,
            'status': self.status,
            'notes': self.notes
        }


class UserSession(Base):
    """
    Track user sessions for analytics
    """
    __tablename__ = "user_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, nullable=False, index=True)
    user_id = Column(String, nullable=True)
    
    start_time = Column(DateTime, default=func.now(), nullable=False)
    end_time = Column(DateTime, nullable=True)
    
    # Session metrics
    total_predictions = Column(Integer, default=0)
    total_faces_detected = Column(Integer, default=0)
    images_processed = Column(Integer, default=0)
    videos_processed = Column(Integer, default=0)
    
    # Device/browser information
    user_agent = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    
    # Privacy settings
    data_retention_allowed = Column(Boolean, default=True)
    analytics_allowed = Column(Boolean, default=True)
    
    def to_dict(self) -> Dict:
        """
        Convert to dictionary for API responses
        """
        return {
            'id': self.id,
            'session_id': self.session_id,
            'user_id': self.user_id,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'total_predictions': self.total_predictions,
            'total_faces_detected': self.total_faces_detected,
            'images_processed': self.images_processed,
            'videos_processed': self.videos_processed,
            'user_agent': self.user_agent,
            'ip_address': self.ip_address,
            'data_retention_allowed': self.data_retention_allowed,
            'analytics_allowed': self.analytics_allowed
        }


class DatabaseManager:
    """
    Database connection and session management
    """
    
    def __init__(self, database_url: str = "sqlite:///./emotion_recognition.db"):
        """
        Initialize database manager
        
        Args:
            database_url: Database connection URL
        """
        self.database_url = database_url
        self.engine = create_engine(database_url, connect_args={"check_same_thread": False} if "sqlite" in database_url else {})
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        
        # Create tables
        self.create_tables()
    
    def create_tables(self):
        """
        Create all database tables
        """
        Base.metadata.create_all(bind=self.engine)
    
    def get_session(self) -> Session:
        """
        Get database session
        """
        return self.SessionLocal()
    
    def close(self):
        """
        Close database connection
        """
        self.engine.dispose()
    
    # Emotion Predictions CRUD
    def save_prediction(self, prediction_data: Dict) -> EmotionPrediction:
        """
        Save emotion prediction to database
        """
        session = self.get_session()
        try:
            prediction = EmotionPrediction(
                image_path=prediction_data.get('image_path'),
                image_data=prediction_data.get('image_data'),
                num_faces=prediction_data.get('num_faces', 0),
                face_boxes=json.dumps(prediction_data.get('face_boxes', [])),
                emotions=json.dumps(prediction_data.get('emotions', [])),
                confidence_scores=json.dumps(prediction_data.get('confidence_scores', [])),
                detection_method=prediction_data.get('detection_method', 'opencv'),
                model_version=prediction_data.get('model_version'),
                processing_time=prediction_data.get('processing_time'),
                source_type=prediction_data.get('source_type', 'upload'),
                session_id=prediction_data.get('session_id'),
                user_id=prediction_data.get('user_id')
            )
            
            session.add(prediction)
            session.commit()
            session.refresh(prediction)
            return prediction
        finally:
            session.close()
    
    def get_predictions(self, limit: int = 100, offset: int = 0, 
                       session_id: Optional[str] = None) -> List[EmotionPrediction]:
        """
        Get emotion predictions with optional filtering
        """
        session = self.get_session()
        try:
            query = session.query(EmotionPrediction)
            
            if session_id:
                query = query.filter(EmotionPrediction.session_id == session_id)
            
            return query.order_by(EmotionPrediction.timestamp.desc()).offset(offset).limit(limit).all()
        finally:
            session.close()
    
    def get_prediction_by_id(self, prediction_id: int) -> Optional[EmotionPrediction]:
        """
        Get prediction by ID
        """
        session = self.get_session()
        try:
            return session.query(EmotionPrediction).filter(EmotionPrediction.id == prediction_id).first()
        finally:
            session.close()
    
    # Statistics CRUD
    def update_daily_statistics(self, emotions: List[str], confidences: List[float],
                               session_id: Optional[str] = None, user_id: Optional[str] = None):
        """
        Update daily emotion statistics
        """
        session = self.get_session()
        try:
            today = datetime.now().date()
            
            # Get or create today's statistics
            stats = session.query(EmotionStatistics).filter(
                func.date(EmotionStatistics.date) == today
            ).first()
            
            if not stats:
                stats = EmotionStatistics(date=datetime.now())
                session.add(stats)
            
            # Update emotion counts
            for emotion in emotions:
                if emotion == 'angry':
                    stats.angry_count += 1
                elif emotion == 'disgust':
                    stats.disgust_count += 1
                elif emotion == 'fear':
                    stats.fear_count += 1
                elif emotion == 'happy':
                    stats.happy_count += 1
                elif emotion == 'sad':
                    stats.sad_count += 1
                elif emotion == 'surprise':
                    stats.surprise_count += 1
                elif emotion == 'neutral':
                    stats.neutral_count += 1
            
            # Update averages
            stats.total_predictions += len(emotions)
            stats.total_faces += len(emotions)
            
            if confidences:
                current_total_confidence = stats.avg_confidence * (stats.total_predictions - len(emotions))
                new_confidence_sum = sum(confidences)
                stats.avg_confidence = (current_total_confidence + new_confidence_sum) / stats.total_predictions
            
            session.commit()
        finally:
            session.close()
    
    def get_statistics(self, days: int = 30) -> List[EmotionStatistics]:
        """
        Get emotion statistics for the last N days
        """
        session = self.get_session()
        try:
            return session.query(EmotionStatistics).order_by(
                EmotionStatistics.date.desc()
            ).limit(days).all()
        finally:
            session.close()
    
    # Session management
    def create_session(self, session_id: str, user_id: Optional[str] = None, 
                      user_agent: Optional[str] = None, ip_address: Optional[str] = None) -> UserSession:
        """
        Create a new user session
        """
        session = self.get_session()
        try:
            user_session = UserSession(
                session_id=session_id,
                user_id=user_id,
                user_agent=user_agent,
                ip_address=ip_address
            )
            session.add(user_session)
            session.commit()
            session.refresh(user_session)
            return user_session
        finally:
            session.close()
    
    def get_session_by_id(self, session_id: str) -> Optional[UserSession]:
        """
        Get session by ID
        """
        session = self.get_session()
        try:
            return session.query(UserSession).filter(UserSession.session_id == session_id).first()
        finally:
            session.close()
    
    def update_session_metrics(self, session_id: str, **metrics):
        """
        Update session metrics
        """
        session = self.get_session()
        try:
            user_session = session.query(UserSession).filter(UserSession.session_id == session_id).first()
            if user_session:
                for key, value in metrics.items():
                    if hasattr(user_session, key):
                        setattr(user_session, key, getattr(user_session, key, 0) + value)
                session.commit()
        finally:
            session.close()
    
    def cleanup_old_data(self, days: int = 30):
        """
        Clean up old data (for privacy compliance)
        """
        session = self.get_session()
        try:
            cutoff_date = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            cutoff_date = cutoff_date - timedelta(days=days)
            
            # Delete old predictions
            session.query(EmotionPrediction).filter(
                EmotionPrediction.timestamp < cutoff_date
            ).delete()
            
            # Delete old sessions
            session.query(UserSession).filter(
                UserSession.start_time < cutoff_date
            ).delete()
            
            session.commit()
        finally:
            session.close()