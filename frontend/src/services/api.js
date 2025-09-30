/**
 * API Service for Emotion Recognition Platform - Vercel Compatible
 */

import axios from 'axios';

// Vercel-compatible API configuration
const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? process.env.REACT_APP_API_URL || '/api'  // Vercel serverless functions
  : 'http://localhost:8000';

class ApiService {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('API Error:', error);
        return Promise.reject(error);
      }
    );
  }

  // Health check
  async healthCheck() {
    try {
      const response = await this.client.get('/health');
      return response.data;
    } catch (error) {
      throw new Error(`Health check failed: ${error.message}`);
    }
  }

  // Simplified prediction for Vercel (base64 only)
  async predictEmotion(file) {
    try {
      // Convert file to base64
      const base64 = await this.fileToBase64(file);
      
      const response = await this.client.post('/predict', {
        image: base64
      });

      return response.data;
    } catch (error) {
      throw new Error(`Emotion prediction failed: ${error.message}`);
    }
  }

  // Real-time prediction (base64) - Compatible with Vercel
  async predictEmotionBase64(imageBase64) {
    try {
      // Remove data URL prefix if present
      const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      
      const response = await this.client.post('/predict', {
        image: base64Data
      });

      return response.data;
    } catch (error) {
      throw new Error(`Real-time emotion prediction failed: ${error.message}`);
    }
  }

  // Batch image prediction for Vercel
  async predictEmotionsBatch(files) {
    try {
      // Convert all files to base64
      const base64Images = await Promise.all(
        files.map(file => this.fileToBase64(file))
      );

      const response = await this.client.post('/predict/batch', base64Images);
      return response.data;
    } catch (error) {
      throw new Error(`Batch emotion prediction failed: ${error.message}`);
    }
  }

  // Statistics (simplified for Vercel)
  async getStatistics() {
    try {
      const response = await this.client.get('/statistics');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }

  // Get supported emotions
  async getEmotions() {
    try {
      const response = await this.client.get('/emotions');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get emotions: ${error.message}`);
    }
  }

  // Utility methods
  getSessionId() {
    return localStorage.getItem('sessionId');
  }

  clearSession() {
    localStorage.removeItem('sessionId');
  }

  // Convert canvas to base64 for webcam
  canvasToBase64(canvas) {
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  }

  // Convert file to base64
  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}

export default new ApiService();