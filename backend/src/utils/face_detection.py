"""
Face Detection and Preprocessing Utilities
"""

import cv2
import numpy as np
from typing import List, Tuple, Optional, Union
import dlib
from mtcnn import MTCNN
import os


class FaceDetector:
    """
    Multi-method face detection class supporting different detection algorithms
    """
    
    def __init__(self, method: str = 'opencv'):
        """
        Initialize face detector
        
        Args:
            method: Detection method ('opencv', 'dlib', 'mtcnn')
        """
        self.method = method.lower()
        self._initialize_detector()
    
    def _initialize_detector(self):
        """
        Initialize the appropriate face detector
        """
        if self.method == 'opencv':
            # Load OpenCV Haar Cascade
            cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            self.detector = cv2.CascadeClassifier(cascade_path)
            
        elif self.method == 'dlib':
            # Load dlib face detector
            self.detector = dlib.get_frontal_face_detector()
            
        elif self.method == 'mtcnn':
            # Initialize MTCNN detector
            self.detector = MTCNN()
            
        else:
            raise ValueError(f"Unsupported detection method: {self.method}")
    
    def detect_faces(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Detect faces in an image
        
        Args:
            image: Input image array (BGR format)
            
        Returns:
            List of bounding boxes as (x, y, width, height)
        """
        if self.method == 'opencv':
            return self._detect_opencv(image)
        elif self.method == 'dlib':
            return self._detect_dlib(image)
        elif self.method == 'mtcnn':
            return self._detect_mtcnn(image)
    
    def _detect_opencv(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Detect faces using OpenCV Haar Cascade
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        faces = self.detector.detectMultiScale(
            gray,
            scaleFactor=1.1,
            minNeighbors=5,
            minSize=(30, 30),
            flags=cv2.CASCADE_SCALE_IMAGE
        )
        return [(x, y, w, h) for (x, y, w, h) in faces]
    
    def _detect_dlib(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Detect faces using dlib
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        faces = self.detector(gray)
        
        face_boxes = []
        for face in faces:
            x = face.left()
            y = face.top()
            w = face.right() - face.left()
            h = face.bottom() - face.top()
            face_boxes.append((x, y, w, h))
            
        return face_boxes
    
    def _detect_mtcnn(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Detect faces using MTCNN
        """
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        result = self.detector.detect_faces(rgb_image)
        
        face_boxes = []
        for face in result:
            x, y, w, h = face['box']
            face_boxes.append((x, y, w, h))
            
        return face_boxes


class ImagePreprocessor:
    """
    Image preprocessing utilities for emotion recognition
    """
    
    @staticmethod
    def preprocess_face(face_image: np.ndarray, target_size: Tuple[int, int] = (48, 48)) -> np.ndarray:
        """
        Preprocess face image for emotion recognition model
        
        Args:
            face_image: Input face image
            target_size: Target image size (width, height)
            
        Returns:
            Preprocessed image array
        """
        # Convert to grayscale if needed
        if len(face_image.shape) == 3:
            face_image = cv2.cvtColor(face_image, cv2.COLOR_BGR2GRAY)
        
        # Resize image
        resized = cv2.resize(face_image, target_size)
        
        # Normalize pixel values
        normalized = resized.astype(np.float32) / 255.0
        
        # Add channel dimension
        preprocessed = np.expand_dims(normalized, axis=-1)
        
        return preprocessed
    
    @staticmethod
    def extract_faces(image: np.ndarray, face_boxes: List[Tuple[int, int, int, int]], 
                     target_size: Tuple[int, int] = (48, 48)) -> List[np.ndarray]:
        """
        Extract and preprocess face regions from image
        
        Args:
            image: Input image
            face_boxes: List of face bounding boxes
            target_size: Target size for extracted faces
            
        Returns:
            List of preprocessed face images
        """
        faces = []
        
        for (x, y, w, h) in face_boxes:
            # Extract face region with some padding
            padding = 10
            x1 = max(0, x - padding)
            y1 = max(0, y - padding)
            x2 = min(image.shape[1], x + w + padding)
            y2 = min(image.shape[0], y + h + padding)
            
            face_roi = image[y1:y2, x1:x2]
            
            if face_roi.size > 0:
                preprocessed_face = ImagePreprocessor.preprocess_face(face_roi, target_size)
                faces.append(preprocessed_face)
        
        return faces
    
    @staticmethod
    def augment_image(image: np.ndarray) -> List[np.ndarray]:
        """
        Apply data augmentation to an image
        
        Args:
            image: Input image
            
        Returns:
            List of augmented images
        """
        augmented_images = [image]  # Original image
        
        # Horizontal flip
        flipped = cv2.flip(image, 1)
        augmented_images.append(flipped)
        
        # Rotation
        height, width = image.shape[:2]
        center = (width // 2, height // 2)
        
        for angle in [-15, 15]:
            rotation_matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
            rotated = cv2.warpAffine(image, rotation_matrix, (width, height))
            augmented_images.append(rotated)
        
        # Brightness adjustment
        for factor in [0.8, 1.2]:
            brightened = cv2.convertScaleAbs(image, alpha=factor, beta=0)
            augmented_images.append(brightened)
        
        return augmented_images
    
    @staticmethod
    def normalize_lighting(image: np.ndarray) -> np.ndarray:
        """
        Normalize lighting conditions in the image
        """
        # Convert to LAB color space
        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        
        # Apply CLAHE to L channel
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        lab[:, :, 0] = clahe.apply(lab[:, :, 0])
        
        # Convert back to BGR
        normalized = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        
        return normalized


class EmotionProcessor:
    """
    Main processor class that combines face detection and emotion recognition
    """
    
    def __init__(self, detection_method: str = 'opencv'):
        """
        Initialize emotion processor
        
        Args:
            detection_method: Face detection method to use
        """
        self.face_detector = FaceDetector(detection_method)
        self.preprocessor = ImagePreprocessor()
    
    def process_image(self, image: np.ndarray) -> List[dict]:
        """
        Process image to detect faces and prepare for emotion recognition
        
        Args:
            image: Input image
            
        Returns:
            List of dictionaries containing face data and bounding boxes
        """
        # Detect faces
        face_boxes = self.face_detector.detect_faces(image)
        
        # Extract and preprocess faces
        faces = self.preprocessor.extract_faces(image, face_boxes)
        
        # Combine face data with bounding boxes
        results = []
        for i, ((x, y, w, h), face) in enumerate(zip(face_boxes, faces)):
            results.append({
                'face_id': i,
                'bbox': (x, y, w, h),
                'face_image': face,
                'confidence': 1.0  # Face detection confidence (placeholder)
            })
        
        return results
    
    def draw_bounding_boxes(self, image: np.ndarray, detections: List[dict], 
                           emotions: Optional[List[Tuple[str, float]]] = None) -> np.ndarray:
        """
        Draw bounding boxes and emotion labels on image
        
        Args:
            image: Input image
            detections: List of face detections
            emotions: Optional list of emotion predictions
            
        Returns:
            Image with annotations
        """
        annotated_image = image.copy()
        
        for i, detection in enumerate(detections):
            x, y, w, h = detection['bbox']
            
            # Draw bounding box
            cv2.rectangle(annotated_image, (x, y), (x + w, y + h), (0, 255, 0), 2)
            
            # Add emotion label if available
            if emotions and i < len(emotions):
                emotion, confidence = emotions[i]
                label = f"{emotion}: {confidence:.2f}"
                
                # Calculate text position
                text_y = y - 10 if y > 30 else y + h + 20
                
                # Draw background for text
                (text_width, text_height), _ = cv2.getTextSize(
                    label, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2
                )
                cv2.rectangle(
                    annotated_image,
                    (x, text_y - text_height - 5),
                    (x + text_width, text_y + 5),
                    (0, 255, 0),
                    -1
                )
                
                # Draw text
                cv2.putText(
                    annotated_image,
                    label,
                    (x, text_y),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 0, 0),
                    2
                )
        
        return annotated_image