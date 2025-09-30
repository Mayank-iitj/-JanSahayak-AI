/**
 * Live Detection Page Component
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Alert,
  Paper,
  Chip,
  Switch,
  FormControlLabel,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
} from '@mui/material';
import {
  PlayArrow as StartIcon,
  Stop as StopIcon,
  PhotoCamera as CaptureIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';

import apiService from '../services/api';

const LiveDetection = ({ sessionId, isConnected, onError }) => {
  const webcamRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [predictions, setPredictions] = useState([]);
  const [lastImage, setLastImage] = useState(null);
  const [detectionInterval, setDetectionInterval] = useState(1000); // ms
  const [detectionMethod, setDetectionMethod] = useState('opencv');
  const [autoDetect, setAutoDetect] = useState(false);
  const [processingTime, setProcessingTime] = useState(0);
  const [totalDetections, setTotalDetections] = useState(0);
  const [error, setError] = useState(null);

  const intervalRef = useRef(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const getEmotionColor = (emotion) => {
    const colors = {
      happy: '#4caf50',
      sad: '#2196f3',
      angry: '#f44336',
      fear: '#9c27b0',
      surprise: '#ff9800',
      disgust: '#795548',
      neutral: '#607d8b',
    };
    return colors[emotion] || '#666';
  };

  const captureAndAnalyze = useCallback(async () => {
    if (!webcamRef.current || !isConnected) {
      return;
    }

    try {
      const imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) {
        return;
      }

      setLastImage(imageSrc);
      
      // Convert data URL to base64
      const base64 = imageSrc.split(',')[1];
      
      const result = await apiService.predictEmotionBase64(base64, detectionMethod);
      
      setPredictions(result.predictions || []);
      setProcessingTime(result.processing_time);
      setTotalDetections(prev => prev + 1);
      setError(null);
      
    } catch (err) {
      console.error('Detection error:', err);
      setError('Failed to analyze image');
      onError('Live detection failed: ' + err.message);
    }
  }, [isConnected, detectionMethod, onError]);

  const startDetection = () => {
    if (!isConnected) {
      onError('Cannot start detection: API not connected');
      return;
    }

    setIsDetecting(true);
    setTotalDetections(0);
    setError(null);
    
    // Immediate capture
    captureAndAnalyze();
    
    if (autoDetect) {
      intervalRef.current = setInterval(captureAndAnalyze, detectionInterval);
    }
  };

  const stopDetection = () => {
    setIsDetecting(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleManualCapture = () => {
    if (isDetecting) {
      captureAndAnalyze();
    }
  };

  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: "user"
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Live Emotion Detection
      </Typography>
      
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Real-time emotion recognition from your webcam feed
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Webcam Feed */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ position: 'relative', mb: 2 }}>
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  height={480}
                  width={640}
                  screenshotFormat="image/jpeg"
                  videoConstraints={videoConstraints}
                  style={{
                    width: '100%',
                    height: 'auto',
                    borderRadius: '8px',
                  }}
                />
                
                {/* Overlay predictions */}
                {predictions.length > 0 && lastImage && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      pointerEvents: 'none',
                    }}
                  >
                    {predictions.map((pred, index) => (
                      <Box
                        key={index}
                        sx={{
                          position: 'absolute',
                          left: `${(pred.bbox[0] / 640) * 100}%`,
                          top: `${(pred.bbox[1] / 480) * 100}%`,
                          width: `${(pred.bbox[2] / 640) * 100}%`,
                          height: `${(pred.bbox[3] / 480) * 100}%`,
                          border: `2px solid ${getEmotionColor(pred.emotion)}`,
                          borderRadius: 1,
                        }}
                      >
                        <Chip
                          label={`${pred.emotion} (${(pred.confidence * 100).toFixed(1)}%)`}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: -8,
                            left: 0,
                            backgroundColor: getEmotionColor(pred.emotion),
                            color: 'white',
                          }}
                        />
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                {!isDetecting ? (
                  <Button
                    variant="contained"
                    startIcon={<StartIcon />}
                    onClick={startDetection}
                    disabled={!isConnected}
                  >
                    Start Detection
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<StopIcon />}
                    onClick={stopDetection}
                  >
                    Stop Detection
                  </Button>
                )}
                
                {isDetecting && !autoDetect && (
                  <Button
                    variant="outlined"
                    startIcon={<CaptureIcon />}
                    onClick={handleManualCapture}
                  >
                    Capture & Analyze
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Controls and Results */}
        <Grid item xs={12} md={4}>
          {/* Settings */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <SettingsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Settings
              </Typography>
              
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Detection Method</InputLabel>
                <Select
                  value={detectionMethod}
                  label="Detection Method"
                  onChange={(e) => setDetectionMethod(e.target.value)}
                  disabled={isDetecting}
                >
                  <MenuItem value="opencv">OpenCV Haar Cascade</MenuItem>
                  <MenuItem value="dlib">Dlib</MenuItem>
                  <MenuItem value="mtcnn">MTCNN</MenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch
                    checked={autoDetect}
                    onChange={(e) => setAutoDetect(e.target.checked)}
                    disabled={isDetecting}
                  />
                }
                label="Auto Detection"
                sx={{ mb: 2 }}
              />

              {autoDetect && (
                <FormControl fullWidth>
                  <InputLabel>Detection Interval</InputLabel>
                  <Select
                    value={detectionInterval}
                    label="Detection Interval"
                    onChange={(e) => setDetectionInterval(e.target.value)}
                    disabled={isDetecting}
                  >
                    <MenuItem value={500}>0.5 seconds</MenuItem>
                    <MenuItem value={1000}>1 second</MenuItem>
                    <MenuItem value={2000}>2 seconds</MenuItem>
                    <MenuItem value={5000}>5 seconds</MenuItem>
                  </Select>
                </FormControl>
              )}
            </CardContent>
          </Card>

          {/* Statistics */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Session Stats
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="textSecondary">
                  Total Detections
                </Typography>
                <Typography variant="h4">
                  {totalDetections}
                </Typography>
              </Box>

              {processingTime > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="textSecondary">
                    Last Processing Time
                  </Typography>
                  <Typography variant="h6">
                    {(processingTime * 1000).toFixed(0)}ms
                  </Typography>
                </Box>
              )}

              <Box>
                <Typography variant="body2" color="textSecondary">
                  Faces Detected
                </Typography>
                <Typography variant="h6">
                  {predictions.length}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Current Predictions */}
          {predictions.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Current Emotions
                </Typography>
                
                {predictions.map((pred, index) => (
                  <Paper
                    key={index}
                    sx={{
                      p: 2,
                      mb: 1,
                      border: `2px solid ${getEmotionColor(pred.emotion)}`,
                    }}
                  >
                    <Typography variant="h6" sx={{ color: getEmotionColor(pred.emotion) }}>
                      {pred.emotion.charAt(0).toUpperCase() + pred.emotion.slice(1)}
                    </Typography>
                    
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2" color="textSecondary">
                        Confidence: {(pred.confidence * 100).toFixed(1)}%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={pred.confidence * 100}
                        sx={{
                          mt: 1,
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: getEmotionColor(pred.emotion),
                          },
                        }}
                      />
                    </Box>
                  </Paper>
                ))}
              </CardContent>
            </Card>
          )}

          {/* No faces detected */}
          {isDetecting && predictions.length === 0 && (
            <Alert severity="info">
              No faces detected in the current frame. Make sure you're visible to the camera.
            </Alert>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default LiveDetection;