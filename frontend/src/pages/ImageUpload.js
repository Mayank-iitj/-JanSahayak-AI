/**
 * Image Upload Page Component
 */

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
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
  LinearProgress,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  PhotoCamera as ImageIcon,
  Delete as ClearIcon,
  Analytics as AnalyzeIcon,
} from '@mui/icons-material';

import apiService from '../services/api';

const ImageUpload = ({ sessionId, isConnected, onError }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [processingTime, setProcessingTime] = useState(0);
  const [detectionMethod, setDetectionMethod] = useState('opencv');
  const [error, setError] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
      
      // Clear previous results
      setPredictions([]);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.bmp', '.gif']
    },
    multiple: false,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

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

  const handleAnalyze = async () => {
    if (!selectedFile || !isConnected) {
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      
      const result = await apiService.predictEmotion(selectedFile, detectionMethod);
      
      setPredictions(result.predictions || []);
      setProcessingTime(result.processing_time);
      
    } catch (err) {
      console.error('Analysis error:', err);
      setError('Failed to analyze image');
      onError('Image analysis failed: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPreview(null);
    setPredictions([]);
    setError(null);
    setProcessingTime(0);
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Image Upload & Analysis
      </Typography>
      
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Upload an image to analyze emotions from detected faces
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Upload Area */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Select Image
              </Typography>
              
              {!selectedFile ? (
                <Paper
                  {...getRootProps()}
                  sx={{
                    p: 4,
                    textAlign: 'center',
                    cursor: 'pointer',
                    border: '2px dashed',
                    borderColor: isDragActive ? 'primary.main' : 'grey.300',
                    backgroundColor: isDragActive ? 'action.hover' : 'background.paper',
                    transition: 'all 0.2s',
                    '&:hover': {
                      borderColor: 'primary.main',
                      backgroundColor: 'action.hover',
                    },
                  }}
                >
                  <input {...getInputProps()} />
                  <UploadIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    {isDragActive ? 'Drop the image here' : 'Drag & drop an image here'}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                    or click to select a file
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Supports: JPEG, PNG, BMP, GIF (max 10MB)
                  </Typography>
                </Paper>
              ) : (
                <Box>
                  <Box sx={{ position: 'relative', mb: 2 }}>
                    <img
                      src={preview}
                      alt="Preview"
                      style={{
                        width: '100%',
                        height: 'auto',
                        maxHeight: '400px',
                        objectFit: 'contain',
                        borderRadius: '8px',
                      }}
                    />
                    
                    {/* Overlay predictions */}
                    {predictions.length > 0 && (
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
                        {predictions.map((pred, index) => {
                          const img = new Image();
                          img.src = preview;
                          
                          return (
                            <Box
                              key={index}
                              sx={{
                                position: 'absolute',
                                left: `${(pred.bbox[0] / img.naturalWidth) * 100}%`,
                                top: `${(pred.bbox[1] / img.naturalHeight) * 100}%`,
                                width: `${(pred.bbox[2] / img.naturalWidth) * 100}%`,
                                height: `${(pred.bbox[3] / img.naturalHeight) * 100}%`,
                                border: `3px solid ${getEmotionColor(pred.emotion)}`,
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
                                  fontWeight: 'bold',
                                }}
                              />
                            </Box>
                          );
                        })}
                      </Box>
                    )}
                  </Box>
                  
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    File: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button
                      variant="outlined"
                      startIcon={<ClearIcon />}
                      onClick={handleClear}
                      disabled={processing}
                    >
                      Clear
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<UploadIcon />}
                      onClick={() => document.querySelector('input[type="file"]').click()}
                      disabled={processing}
                    >
                      Choose Different
                    </Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Analysis Controls and Results */}
        <Grid item xs={12} md={6}>
          {/* Controls */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Analysis Settings
              </Typography>
              
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Detection Method</InputLabel>
                <Select
                  value={detectionMethod}
                  label="Detection Method"
                  onChange={(e) => setDetectionMethod(e.target.value)}
                  disabled={processing}
                >
                  <MenuItem value="opencv">OpenCV Haar Cascade</MenuItem>
                  <MenuItem value="dlib">Dlib</MenuItem>
                  <MenuItem value="mtcnn">MTCNN</MenuItem>
                </Select>
              </FormControl>

              <Button
                fullWidth
                variant="contained"
                startIcon={processing ? <CircularProgress size={20} /> : <AnalyzeIcon />}
                onClick={handleAnalyze}
                disabled={!selectedFile || processing || !isConnected}
              >
                {processing ? 'Analyzing...' : 'Analyze Emotions'}
              </Button>

              {processingTime > 0 && (
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1, textAlign: 'center' }}>
                  Processing time: {(processingTime * 1000).toFixed(0)}ms
                </Typography>
              )}
            </CardContent>
          </Card>

          {/* Results */}
          {predictions.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Detected Emotions ({predictions.length} face{predictions.length !== 1 ? 's' : ''})
                </Typography>
                
                {predictions.map((pred, index) => (
                  <Paper
                    key={index}
                    sx={{
                      p: 3,
                      mb: 2,
                      border: `2px solid ${getEmotionColor(pred.emotion)}`,
                    }}
                  >
                    <Typography variant="h5" sx={{ color: getEmotionColor(pred.emotion), mb: 1 }}>
                      {pred.emotion.charAt(0).toUpperCase() + pred.emotion.slice(1)}
                    </Typography>
                    
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Confidence: {(pred.confidence * 100).toFixed(1)}%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={pred.confidence * 100}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: getEmotionColor(pred.emotion),
                          },
                        }}
                      />
                    </Box>
                    
                    <Typography variant="body2" color="textSecondary">
                      Face {index + 1} • Position: ({pred.bbox[0]}, {pred.bbox[1]}) • 
                      Size: {pred.bbox[2]}×{pred.bbox[3]}px
                    </Typography>
                  </Paper>
                ))}
              </CardContent>
            </Card>
          )}

          {/* No faces detected */}
          {selectedFile && predictions.length === 0 && !processing && processingTime > 0 && (
            <Alert severity="info">
              <Typography variant="body1">
                No faces detected in the uploaded image.
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Try uploading an image with clear, visible faces or experiment with different detection methods.
              </Typography>
            </Alert>
          )}

          {/* Instructions */}
          {!selectedFile && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <ImageIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Tips for Best Results
                </Typography>
                
                <Typography variant="body2" component="div" sx={{ '& li': { mb: 1 } }}>
                  <ul>
                    <li>Use high-quality images with clear, well-lit faces</li>
                    <li>Ensure faces are not too small (at least 50×50 pixels)</li>
                    <li>Avoid heavily cropped or rotated faces</li>
                    <li>Multiple faces in one image are supported</li>
                    <li>Supported formats: JPEG, PNG, BMP, GIF</li>
                  </ul>
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default ImageUpload;