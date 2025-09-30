"""
Emotion Recognition CNN Model
"""

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
import numpy as np
from typing import Tuple, List
import os


class EmotionCNN:
    """
    Convolutional Neural Network for emotion recognition
    Classifies 7 basic emotions: anger, disgust, fear, happiness, sadness, surprise, neutral
    """
    
    def __init__(self, input_shape: Tuple[int, int, int] = (48, 48, 1)):
        self.input_shape = input_shape
        self.num_classes = 7
        self.emotion_labels = [
            'angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral'
        ]
        self.model = None
        
    def build_model(self) -> keras.Model:
        """
        Build CNN architecture for emotion recognition
        """
        model = keras.Sequential([
            # First Convolutional Block
            layers.Conv2D(32, (3, 3), activation='relu', input_shape=self.input_shape),
            layers.BatchNormalization(),
            layers.Conv2D(32, (3, 3), activation='relu'),
            layers.MaxPooling2D(pool_size=(2, 2)),
            layers.Dropout(0.25),
            
            # Second Convolutional Block
            layers.Conv2D(64, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.Conv2D(64, (3, 3), activation='relu'),
            layers.MaxPooling2D(pool_size=(2, 2)),
            layers.Dropout(0.25),
            
            # Third Convolutional Block
            layers.Conv2D(128, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.Conv2D(128, (3, 3), activation='relu'),
            layers.MaxPooling2D(pool_size=(2, 2)),
            layers.Dropout(0.25),
            
            # Fourth Convolutional Block
            layers.Conv2D(256, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.25),
            
            # Dense Layers
            layers.Flatten(),
            layers.Dense(512, activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.5),
            layers.Dense(256, activation='relu'),
            layers.Dropout(0.5),
            layers.Dense(self.num_classes, activation='softmax')
        ])
        
        self.model = model
        return model
    
    def compile_model(self, learning_rate: float = 0.001):
        """
        Compile the model with optimizer, loss, and metrics
        """
        if self.model is None:
            self.build_model()
            
        optimizer = keras.optimizers.Adam(learning_rate=learning_rate)
        
        self.model.compile(
            optimizer=optimizer,
            loss='categorical_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
    def train(self, X_train: np.ndarray, y_train: np.ndarray, 
              X_val: np.ndarray, y_val: np.ndarray,
              epochs: int = 50, batch_size: int = 32) -> keras.callbacks.History:
        """
        Train the emotion recognition model
        """
        if self.model is None:
            self.compile_model()
            
        # Callbacks
        callbacks = [
            keras.callbacks.EarlyStopping(
                monitor='val_accuracy',
                patience=10,
                restore_best_weights=True
            ),
            keras.callbacks.ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.5,
                patience=5,
                min_lr=1e-7
            ),
            keras.callbacks.ModelCheckpoint(
                filepath='../models/best_emotion_model.h5',
                monitor='val_accuracy',
                save_best_only=True,
                save_weights_only=False,
                verbose=1
            )
        ]
        
        # Data augmentation
        datagen = keras.preprocessing.image.ImageDataGenerator(
            rotation_range=20,
            width_shift_range=0.2,
            height_shift_range=0.2,
            horizontal_flip=True,
            zoom_range=0.2,
            shear_range=0.2,
            fill_mode='nearest'
        )
        
        # Fit data generator
        datagen.fit(X_train)
        
        # Train model
        history = self.model.fit(
            datagen.flow(X_train, y_train, batch_size=batch_size),
            steps_per_epoch=len(X_train) // batch_size,
            epochs=epochs,
            validation_data=(X_val, y_val),
            callbacks=callbacks,
            verbose=1
        )
        
        return history
    
    def predict_emotion(self, face_image: np.ndarray) -> Tuple[str, float]:
        """
        Predict emotion from a face image
        
        Args:
            face_image: Preprocessed face image array
            
        Returns:
            Tuple of (predicted_emotion, confidence_score)
        """
        if self.model is None:
            raise ValueError("Model not loaded. Please load or train a model first.")
            
        # Ensure image has correct shape
        if len(face_image.shape) == 2:
            face_image = np.expand_dims(face_image, axis=-1)
        if len(face_image.shape) == 3:
            face_image = np.expand_dims(face_image, axis=0)
            
        # Predict
        predictions = self.model.predict(face_image, verbose=0)
        emotion_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][emotion_idx])
        
        return self.emotion_labels[emotion_idx], confidence
    
    def predict_emotions_batch(self, face_images: np.ndarray) -> List[Tuple[str, float]]:
        """
        Predict emotions for multiple face images
        """
        if self.model is None:
            raise ValueError("Model not loaded. Please load or train a model first.")
            
        predictions = self.model.predict(face_images, verbose=0)
        results = []
        
        for pred in predictions:
            emotion_idx = np.argmax(pred)
            confidence = float(pred[emotion_idx])
            results.append((self.emotion_labels[emotion_idx], confidence))
            
        return results
    
    def save_model(self, filepath: str):
        """
        Save the trained model
        """
        if self.model is None:
            raise ValueError("No model to save. Please train or load a model first.")
            
        self.model.save(filepath)
        print(f"Model saved to {filepath}")
    
    def load_model(self, filepath: str):
        """
        Load a pre-trained model
        """
        if os.path.exists(filepath):
            self.model = keras.models.load_model(filepath)
            print(f"Model loaded from {filepath}")
        else:
            raise FileNotFoundError(f"Model file not found: {filepath}")
    
    def get_model_summary(self):
        """
        Get model architecture summary
        """
        if self.model is None:
            self.build_model()
        return self.model.summary()


def create_emotion_model(input_shape: Tuple[int, int, int] = (48, 48, 1)) -> EmotionCNN:
    """
    Factory function to create and return an EmotionCNN instance
    """
    return EmotionCNN(input_shape)