"""
Training Script for Emotion Recognition Model
"""

import os
import sys
import argparse
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import classification_report, confusion_matrix
import tensorflow as tf
from tensorflow import keras
import json
from datetime import datetime

# Add src to path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from models.emotion_cnn import EmotionCNN
from utils.data_loader import DatasetLoader, DataAugmentation
from utils.database import DatabaseManager


class EmotionTrainer:
    """
    Training pipeline for emotion recognition models
    """
    
    def __init__(self, config: dict):
        """
        Initialize trainer with configuration
        
        Args:
            config: Training configuration dictionary
        """
        self.config = config
        self.model = None
        self.data_loader = DatasetLoader(config.get('data_dir', '../data'))
        self.db_manager = DatabaseManager()
        
        # Create directories
        self.model_dir = config.get('model_dir', '../models')
        self.results_dir = config.get('results_dir', '../results')
        os.makedirs(self.model_dir, exist_ok=True)
        os.makedirs(self.results_dir, exist_ok=True)
    
    def load_data(self):
        """
        Load and prepare training data
        """
        print("Loading dataset...")
        
        if self.config['dataset'] == 'fer2013':
            # Load FER2013 dataset
            if 'csv_path' in self.config:
                X, y = self.data_loader.load_fer2013(self.config['csv_path'])
            else:
                # Try to download if credentials provided
                if 'kaggle_username' in self.config and 'kaggle_key' in self.config:
                    self.data_loader.download_fer2013(
                        self.config['kaggle_username'],
                        self.config['kaggle_key']
                    )
                X, y = self.data_loader.load_fer2013()
        
        elif self.config['dataset'] == 'custom':
            # Load custom dataset
            X, y = self.data_loader.load_custom_dataset(self.config['dataset_path'])
        
        else:
            raise ValueError(f"Unsupported dataset: {self.config['dataset']}")
        
        # Prepare data splits
        self.X_train, self.X_val, self.X_test, self.y_train, self.y_val, self.y_test = \
            self.data_loader.prepare_data(
                X, y,
                test_size=self.config.get('test_size', 0.2),
                val_size=self.config.get('val_size', 0.2),
                random_state=self.config.get('random_state', 42)
            )
        
        # Balance dataset if requested
        if self.config.get('balance_dataset', False):
            print("Balancing dataset...")
            self.X_train, self.y_train = DataAugmentation.balance_dataset(
                self.X_train, self.y_train
            )
        
        print(f"Data loaded successfully!")
        print(f"Training samples: {len(self.X_train)}")
        print(f"Validation samples: {len(self.X_val)}")
        print(f"Test samples: {len(self.X_test)}")
    
    def create_model(self):
        """
        Create and compile the emotion recognition model
        """
        print("Creating model...")
        
        # Initialize model
        input_shape = self.config.get('input_shape', (48, 48, 1))
        self.model = EmotionCNN(input_shape)
        
        # Build and compile
        self.model.build_model()
        self.model.compile_model(learning_rate=self.config.get('learning_rate', 0.001))
        
        print("Model created successfully!")
        print(f"Model parameters: {self.model.model.count_params():,}")
    
    def train_model(self):
        """
        Train the emotion recognition model
        """
        print("Starting training...")
        
        # Record training start in database
        training_record_data = {
            'model_name': self.config.get('model_name', 'emotion_cnn'),
            'model_architecture': json.dumps(self.config.get('model_config', {})),
            'hyperparameters': json.dumps({
                'learning_rate': self.config.get('learning_rate', 0.001),
                'batch_size': self.config.get('batch_size', 32),
                'epochs': self.config.get('epochs', 50)
            }),
            'dataset_name': self.config['dataset'],
            'train_samples': len(self.X_train),
            'val_samples': len(self.X_val),
            'test_samples': len(self.X_test)
        }
        
        # Train model
        history = self.model.train(
            self.X_train, self.y_train,
            self.X_val, self.y_val,
            epochs=self.config.get('epochs', 50),
            batch_size=self.config.get('batch_size', 32)
        )
        
        print("Training completed!")
        
        # Save training history
        self.training_history = history.history
        self.save_training_plots()
        
        return history
    
    def evaluate_model(self):
        """
        Evaluate the trained model on test set
        """
        print("Evaluating model...")
        
        # Get predictions
        y_pred = self.model.model.predict(self.X_test)
        y_pred_classes = np.argmax(y_pred, axis=1)
        y_true_classes = np.argmax(self.y_test, axis=1)
        
        # Calculate metrics
        test_loss, test_accuracy, test_precision, test_recall = self.model.model.evaluate(
            self.X_test, self.y_test, verbose=0
        )
        
        print(f"Test Accuracy: {test_accuracy:.4f}")
        print(f"Test Precision: {test_precision:.4f}")
        print(f"Test Recall: {test_recall:.4f}")
        
        # Classification report
        emotion_labels = self.data_loader.emotion_labels
        report = classification_report(
            y_true_classes, y_pred_classes,
            target_names=emotion_labels,
            output_dict=True
        )
        
        print("\nClassification Report:")
        print(classification_report(y_true_classes, y_pred_classes, target_names=emotion_labels))
        
        # Confusion matrix
        cm = confusion_matrix(y_true_classes, y_pred_classes)
        
        # Save evaluation results
        self.save_evaluation_results(test_accuracy, test_precision, test_recall, report, cm)
        
        return {
            'test_accuracy': test_accuracy,
            'test_precision': test_precision,
            'test_recall': test_recall,
            'classification_report': report,
            'confusion_matrix': cm
        }
    
    def save_training_plots(self):
        """
        Save training history plots
        """
        print("Saving training plots...")
        
        fig, axes = plt.subplots(2, 2, figsize=(15, 10))
        
        # Accuracy plot
        axes[0, 0].plot(self.training_history['accuracy'], label='Training Accuracy')
        axes[0, 0].plot(self.training_history['val_accuracy'], label='Validation Accuracy')
        axes[0, 0].set_title('Model Accuracy')
        axes[0, 0].set_xlabel('Epoch')
        axes[0, 0].set_ylabel('Accuracy')
        axes[0, 0].legend()
        axes[0, 0].grid(True)
        
        # Loss plot
        axes[0, 1].plot(self.training_history['loss'], label='Training Loss')
        axes[0, 1].plot(self.training_history['val_loss'], label='Validation Loss')
        axes[0, 1].set_title('Model Loss')
        axes[0, 1].set_xlabel('Epoch')
        axes[0, 1].set_ylabel('Loss')
        axes[0, 1].legend()
        axes[0, 1].grid(True)
        
        # Precision plot
        if 'precision' in self.training_history:
            axes[1, 0].plot(self.training_history['precision'], label='Training Precision')
            axes[1, 0].plot(self.training_history['val_precision'], label='Validation Precision')
            axes[1, 0].set_title('Model Precision')
            axes[1, 0].set_xlabel('Epoch')
            axes[1, 0].set_ylabel('Precision')
            axes[1, 0].legend()
            axes[1, 0].grid(True)
        
        # Recall plot
        if 'recall' in self.training_history:
            axes[1, 1].plot(self.training_history['recall'], label='Training Recall')
            axes[1, 1].plot(self.training_history['val_recall'], label='Validation Recall')
            axes[1, 1].set_title('Model Recall')
            axes[1, 1].set_xlabel('Epoch')
            axes[1, 1].set_ylabel('Recall')
            axes[1, 1].legend()
            axes[1, 1].grid(True)
        
        plt.tight_layout()
        plt.savefig(os.path.join(self.results_dir, 'training_history.png'), dpi=300, bbox_inches='tight')
        plt.close()
        
        # Save history as JSON
        with open(os.path.join(self.results_dir, 'training_history.json'), 'w') as f:
            # Convert numpy arrays to lists for JSON serialization
            history_serializable = {}
            for key, values in self.training_history.items():
                history_serializable[key] = [float(v) for v in values]
            json.dump(history_serializable, f, indent=2)
    
    def save_evaluation_results(self, accuracy, precision, recall, report, confusion_matrix):
        """
        Save evaluation results and plots
        """
        print("Saving evaluation results...")
        
        # Save confusion matrix plot
        plt.figure(figsize=(10, 8))
        sns.heatmap(
            confusion_matrix,
            annot=True,
            fmt='d',
            cmap='Blues',
            xticklabels=self.data_loader.emotion_labels,
            yticklabels=self.data_loader.emotion_labels
        )
        plt.title('Confusion Matrix')
        plt.xlabel('Predicted Label')
        plt.ylabel('True Label')
        plt.tight_layout()
        plt.savefig(os.path.join(self.results_dir, 'confusion_matrix.png'), dpi=300, bbox_inches='tight')
        plt.close()
        
        # Save detailed results
        results = {
            'test_accuracy': float(accuracy),
            'test_precision': float(precision),
            'test_recall': float(recall),
            'classification_report': report,
            'confusion_matrix': confusion_matrix.tolist(),
            'training_config': self.config,
            'timestamp': datetime.now().isoformat()
        }
        
        with open(os.path.join(self.results_dir, 'evaluation_results.json'), 'w') as f:
            json.dump(results, f, indent=2)
    
    def save_model(self):
        """
        Save the trained model
        """
        print("Saving model...")
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        model_name = f"emotion_model_{timestamp}.h5"
        model_path = os.path.join(self.model_dir, model_name)
        
        self.model.save_model(model_path)
        
        # Also save as 'latest_model.h5'
        latest_path = os.path.join(self.model_dir, 'latest_model.h5')
        self.model.save_model(latest_path)
        
        print(f"Model saved to {model_path}")
        return model_path
    
    def run_training_pipeline(self):
        """
        Run the complete training pipeline
        """
        print("Starting emotion recognition training pipeline...")
        print(f"Configuration: {json.dumps(self.config, indent=2)}")
        
        # Load data
        self.load_data()
        
        # Create model
        self.create_model()
        
        # Train model
        history = self.train_model()
        
        # Evaluate model
        evaluation_results = self.evaluate_model()
        
        # Save model
        model_path = self.save_model()
        
        print("\nTraining pipeline completed successfully!")
        print(f"Model saved to: {model_path}")
        print(f"Results saved to: {self.results_dir}")
        
        return {
            'model_path': model_path,
            'evaluation_results': evaluation_results,
            'training_history': self.training_history
        }


def load_config(config_path: str) -> dict:
    """
    Load training configuration from JSON file
    """
    with open(config_path, 'r') as f:
        return json.load(f)


def main():
    """
    Main training script
    """
    parser = argparse.ArgumentParser(description='Train Emotion Recognition Model')
    parser.add_argument('--config', type=str, required=True, help='Path to configuration file')
    parser.add_argument('--dataset', type=str, help='Dataset type (fer2013, custom)')
    parser.add_argument('--epochs', type=int, help='Number of training epochs')
    parser.add_argument('--batch_size', type=int, help='Batch size')
    parser.add_argument('--learning_rate', type=float, help='Learning rate')
    
    args = parser.parse_args()
    
    # Load configuration
    config = load_config(args.config)
    
    # Override config with command line arguments
    if args.dataset:
        config['dataset'] = args.dataset
    if args.epochs:
        config['epochs'] = args.epochs
    if args.batch_size:
        config['batch_size'] = args.batch_size
    if args.learning_rate:
        config['learning_rate'] = args.learning_rate
    
    # Create trainer and run pipeline
    trainer = EmotionTrainer(config)
    results = trainer.run_training_pipeline()
    
    print("\nTraining completed successfully!")
    print(f"Final test accuracy: {results['evaluation_results']['test_accuracy']:.4f}")


if __name__ == "__main__":
    main()