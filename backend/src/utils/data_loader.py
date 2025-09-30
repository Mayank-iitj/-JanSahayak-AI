"""
Data Loading and Management for Emotion Recognition
"""

import os
import pandas as pd
import numpy as np
import cv2
from typing import Tuple, List, Optional
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import tensorflow as tf
from tensorflow import keras
import zipfile
import requests
from pathlib import Path


class DatasetLoader:
    """
    Load and manage emotion recognition datasets
    """
    
    def __init__(self, data_dir: str = "../data"):
        """
        Initialize dataset loader
        
        Args:
            data_dir: Directory containing datasets
        """
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(exist_ok=True)
        
        self.emotion_labels = [
            'angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral'
        ]
        self.label_encoder = LabelEncoder()
        self.label_encoder.fit(self.emotion_labels)
    
    def download_fer2013(self, kaggle_username: str, kaggle_key: str) -> bool:
        """
        Download FER2013 dataset from Kaggle
        
        Args:
            kaggle_username: Kaggle username
            kaggle_key: Kaggle API key
            
        Returns:
            Success status
        """
        try:
            import kaggle
            
            # Set Kaggle credentials
            os.environ['KAGGLE_USERNAME'] = kaggle_username
            os.environ['KAGGLE_KEY'] = kaggle_key
            
            # Download dataset
            kaggle.api.dataset_download_files(
                'deadskull7/fer2013',
                path=str(self.data_dir),
                unzip=True
            )
            
            print("FER2013 dataset downloaded successfully")
            return True
            
        except Exception as e:
            print(f"Error downloading FER2013: {e}")
            return False
    
    def load_fer2013(self, csv_path: Optional[str] = None) -> Tuple[np.ndarray, np.ndarray]:
        """
        Load FER2013 dataset from CSV file
        
        Args:
            csv_path: Path to FER2013 CSV file
            
        Returns:
            Tuple of (images, labels)
        """
        if csv_path is None:
            csv_path = self.data_dir / "fer2013.csv"
        
        if not os.path.exists(csv_path):
            raise FileNotFoundError(f"FER2013 CSV file not found: {csv_path}")
        
        # Load CSV
        df = pd.read_csv(csv_path)
        
        # Parse pixel data
        images = []
        labels = []
        
        for index, row in df.iterrows():
            # Parse pixels
            pixels = list(map(int, row['pixels'].split()))
            image = np.array(pixels).reshape(48, 48)
            
            # Normalize
            image = image.astype(np.float32) / 255.0
            
            # Add channel dimension
            image = np.expand_dims(image, axis=-1)
            
            images.append(image)
            labels.append(row['emotion'])
        
        # Convert to numpy arrays
        X = np.array(images)
        y = np.array(labels)
        
        print(f"Loaded FER2013: {X.shape[0]} images, {len(np.unique(y))} classes")
        
        return X, y
    
    def load_custom_dataset(self, dataset_path: str) -> Tuple[np.ndarray, np.ndarray]:
        """
        Load custom dataset from folder structure:
        dataset_path/
        ├── angry/
        ├── disgust/
        ├── fear/
        ├── happy/
        ├── sad/
        ├── surprise/
        └── neutral/
        
        Args:
            dataset_path: Path to dataset root directory
            
        Returns:
            Tuple of (images, labels)
        """
        dataset_path = Path(dataset_path)
        
        if not dataset_path.exists():
            raise FileNotFoundError(f"Dataset path not found: {dataset_path}")
        
        images = []
        labels = []
        
        for emotion_label in self.emotion_labels:
            emotion_dir = dataset_path / emotion_label
            
            if emotion_dir.exists():
                for img_path in emotion_dir.glob("*"):
                    if img_path.suffix.lower() in ['.jpg', '.jpeg', '.png', '.bmp']:
                        # Load and preprocess image
                        image = cv2.imread(str(img_path), cv2.IMREAD_GRAYSCALE)
                        
                        if image is not None:
                            # Resize to 48x48
                            image = cv2.resize(image, (48, 48))
                            
                            # Normalize
                            image = image.astype(np.float32) / 255.0
                            
                            # Add channel dimension
                            image = np.expand_dims(image, axis=-1)
                            
                            images.append(image)
                            labels.append(emotion_label)
        
        # Convert to numpy arrays
        X = np.array(images)
        y = np.array(labels)
        
        print(f"Loaded custom dataset: {X.shape[0]} images, {len(np.unique(y))} classes")
        
        return X, y
    
    def prepare_data(self, X: np.ndarray, y: np.ndarray, 
                    test_size: float = 0.2, val_size: float = 0.2,
                    random_state: int = 42) -> Tuple[np.ndarray, ...]:
        """
        Prepare data for training by splitting and encoding labels
        
        Args:
            X: Input images
            y: Labels
            test_size: Test set proportion
            val_size: Validation set proportion (from training set)
            random_state: Random seed
            
        Returns:
            Tuple of (X_train, X_val, X_test, y_train, y_val, y_test)
        """
        # Encode labels to integers
        y_encoded = self.label_encoder.transform(y)
        
        # Convert to categorical
        y_categorical = keras.utils.to_categorical(y_encoded, num_classes=len(self.emotion_labels))
        
        # Split into train and test
        X_train, X_test, y_train, y_test = train_test_split(
            X, y_categorical, test_size=test_size, random_state=random_state, stratify=y_encoded
        )
        
        # Split train into train and validation
        X_train, X_val, y_train, y_val = train_test_split(
            X_train, y_train, test_size=val_size, random_state=random_state
        )
        
        print(f"Data split:")
        print(f"  Training: {X_train.shape[0]} samples")
        print(f"  Validation: {X_val.shape[0]} samples")
        print(f"  Test: {X_test.shape[0]} samples")
        
        return X_train, X_val, X_test, y_train, y_val, y_test
    
    def save_processed_data(self, X_train: np.ndarray, X_val: np.ndarray, X_test: np.ndarray,
                           y_train: np.ndarray, y_val: np.ndarray, y_test: np.ndarray,
                           save_path: Optional[str] = None):
        """
        Save processed data to files
        
        Args:
            X_train, X_val, X_test: Training, validation, and test images
            y_train, y_val, y_test: Training, validation, and test labels
            save_path: Directory to save files
        """
        if save_path is None:
            save_path = self.data_dir / "processed"
        else:
            save_path = Path(save_path)
        
        save_path.mkdir(exist_ok=True)
        
        # Save arrays
        np.savez_compressed(
            save_path / "emotion_data.npz",
            X_train=X_train, X_val=X_val, X_test=X_test,
            y_train=y_train, y_val=y_val, y_test=y_test
        )
        
        print(f"Processed data saved to {save_path}")
    
    def load_processed_data(self, save_path: Optional[str] = None) -> Tuple[np.ndarray, ...]:
        """
        Load previously processed data
        
        Args:
            save_path: Directory containing saved files
            
        Returns:
            Tuple of (X_train, X_val, X_test, y_train, y_val, y_test)
        """
        if save_path is None:
            save_path = self.data_dir / "processed"
        else:
            save_path = Path(save_path)
        
        data_file = save_path / "emotion_data.npz"
        
        if not data_file.exists():
            raise FileNotFoundError(f"Processed data file not found: {data_file}")
        
        # Load data
        data = np.load(data_file)
        
        return (
            data['X_train'], data['X_val'], data['X_test'],
            data['y_train'], data['y_val'], data['y_test']
        )


class DataAugmentation:
    """
    Data augmentation utilities for emotion recognition
    """
    
    @staticmethod
    def create_data_generator(X_train: np.ndarray, y_train: np.ndarray, 
                            batch_size: int = 32) -> keras.preprocessing.image.ImageDataGenerator:
        """
        Create data generator with augmentation
        
        Args:
            X_train: Training images
            y_train: Training labels
            batch_size: Batch size
            
        Returns:
            Configured data generator
        """
        datagen = keras.preprocessing.image.ImageDataGenerator(
            rotation_range=20,
            width_shift_range=0.2,
            height_shift_range=0.2,
            horizontal_flip=True,
            zoom_range=0.2,
            shear_range=0.2,
            fill_mode='nearest'
        )
        
        datagen.fit(X_train)
        
        return datagen.flow(X_train, y_train, batch_size=batch_size)
    
    @staticmethod
    def balance_dataset(X: np.ndarray, y: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Balance dataset by augmenting minority classes
        
        Args:
            X: Input images
            y: Labels (categorical)
            
        Returns:
            Balanced dataset
        """
        # Get class counts
        class_counts = np.sum(y, axis=0)
        max_count = int(np.max(class_counts))
        
        balanced_X = []
        balanced_y = []
        
        for class_idx in range(len(class_counts)):
            # Get samples for this class
            class_mask = y[:, class_idx] == 1
            class_X = X[class_mask]
            class_y = y[class_mask]
            
            # Add original samples
            balanced_X.append(class_X)
            balanced_y.append(class_y)
            
            # Calculate how many more samples needed
            current_count = len(class_X)
            needed = max_count - current_count
            
            if needed > 0:
                # Generate augmented samples
                datagen = keras.preprocessing.image.ImageDataGenerator(
                    rotation_range=15,
                    width_shift_range=0.1,
                    height_shift_range=0.1,
                    horizontal_flip=True,
                    zoom_range=0.1
                )
                
                augmented_X = []
                augmented_y = []
                
                # Generate until we have enough samples
                gen = datagen.flow(class_X, class_y, batch_size=1)
                for _ in range(needed):
                    batch_x, batch_y = next(gen)
                    augmented_X.append(batch_x[0])
                    augmented_y.append(batch_y[0])
                
                balanced_X.append(np.array(augmented_X))
                balanced_y.append(np.array(augmented_y))
        
        # Combine all classes
        final_X = np.concatenate(balanced_X, axis=0)
        final_y = np.concatenate(balanced_y, axis=0)
        
        # Shuffle
        indices = np.random.permutation(len(final_X))
        final_X = final_X[indices]
        final_y = final_y[indices]
        
        return final_X, final_y