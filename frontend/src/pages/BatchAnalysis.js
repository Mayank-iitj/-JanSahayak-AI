/**
 * Batch Analysis Page Component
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
  LinearProgress,
  CircularProgress,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  BatchPrediction as BatchIcon,
  ExpandMore as ExpandMoreIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';

import apiService from '../services/api';

const BatchAnalysis = ({ sessionId, isConnected, onError }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [results, setResults] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [totalProcessingTime, setTotalProcessingTime] = useState(0);
  const [error, setError] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const validFiles = acceptedFiles.filter(file => {
      const isValid = file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024;
      return isValid;
    });

    if (validFiles.length !== acceptedFiles.length) {
      onError('Some files were rejected. Please ensure all files are images under 10MB.');
    }

    setSelectedFiles(validFiles);
    setResults([]);
    setError(null);
    setProgress(0);
  }, [onError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.bmp', '.gif']
    },
    multiple: true,
    maxSize: 10 * 1024 * 1024, // 10MB per file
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

  const handleBatchAnalysis = async () => {
    if (selectedFiles.length === 0 || !isConnected) {
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      setProgress(0);

      const startTime = Date.now();
      const batchResult = await apiService.predictEmotionsBatch(selectedFiles);
      const endTime = Date.now();

      setResults(batchResult.results || []);
      setTotalProcessingTime(endTime - startTime);
      setProgress(100);

    } catch (err) {
      console.error('Batch analysis error:', err);
      setError('Failed to analyze batch');
      onError('Batch analysis failed: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleClear = () => {
    setSelectedFiles([]);
    setResults([]);
    setError(null);
    setProgress(0);
    setTotalProcessingTime(0);
  };

  const getTotalStats = () => {
    const totalFaces = results.reduce((sum, result) => sum + result.num_faces, 0);
    const totalEmotions = results.reduce((sum, result) => sum + result.predictions.length, 0);
    const emotionCounts = {};

    results.forEach(result => {
      result.predictions.forEach(pred => {
        emotionCounts[pred.emotion] = (emotionCounts[pred.emotion] || 0) + 1;
      });
    });

    return { totalFaces, totalEmotions, emotionCounts };
  };

  const stats = results.length > 0 ? getTotalStats() : null;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Batch Image Analysis
      </Typography>
      
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Upload multiple images for simultaneous emotion analysis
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
                Select Images
              </Typography>
              
              {selectedFiles.length === 0 ? (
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
                  <BatchIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h6" gutterBottom>
                    {isDragActive ? 'Drop the images here' : 'Drag & drop images here'}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                    or click to select multiple files
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Supports: JPEG, PNG, BMP, GIF (max 10MB each)
                  </Typography>
                </Paper>
              ) : (
                <Box>
                  <Typography variant="body1" gutterBottom>
                    Selected {selectedFiles.length} image{selectedFiles.length !== 1 ? 's' : ''}
                  </Typography>
                  
                  <Box sx={{ mb: 2, maxHeight: 200, overflow: 'auto' }}>
                    {selectedFiles.map((file, index) => (
                      <Chip
                        key={index}
                        label={`${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`}
                        variant="outlined"
                        sx={{ m: 0.5 }}
                      />
                    ))}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button
                      variant="outlined"
                      startIcon={<ClearIcon />}
                      onClick={handleClear}
                      disabled={processing}
                    >
                      Clear All
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<UploadIcon />}
                      onClick={() => document.querySelector('input[type="file"]').click()}
                      disabled={processing}
                    >
                      Add More
                    </Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Analysis Button */}
          {selectedFiles.length > 0 && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  startIcon={processing ? <CircularProgress size={20} /> : <BatchIcon />}
                  onClick={handleBatchAnalysis}
                  disabled={processing || !isConnected}
                >
                  {processing ? 'Analyzing...' : `Analyze ${selectedFiles.length} Images`}
                </Button>

                {processing && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Processing images...
                    </Typography>
                    <LinearProgress 
                      variant="indeterminate"
                      sx={{ borderRadius: 2 }}
                    />
                  </Box>
                )}

                {totalProcessingTime > 0 && (
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 1, textAlign: 'center' }}>
                    Total processing time: {(totalProcessingTime / 1000).toFixed(2)}s
                  </Typography>
                )}
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Results */}
        <Grid item xs={12} md={6}>
          {stats && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Batch Analysis Summary
                </Typography>
                
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={4}>
                    <Typography variant="h4" color="primary">
                      {results.length}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Images
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="h4" color="primary">
                      {stats.totalFaces}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Faces
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="h4" color="primary">
                      {stats.totalEmotions}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Emotions
                    </Typography>
                  </Grid>
                </Grid>

                {Object.keys(stats.emotionCounts).length > 0 && (
                  <Box>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Emotion Distribution:
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {Object.entries(stats.emotionCounts)
                        .sort(([,a], [,b]) => b - a)
                        .map(([emotion, count]) => (
                          <Chip
                            key={emotion}
                            label={`${emotion}: ${count}`}
                            size="small"
                            sx={{
                              backgroundColor: getEmotionColor(emotion),
                              color: 'white',
                            }}
                          />
                        ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}

          {/* Detailed Results */}
          {results.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Detailed Results
                </Typography>
                
                {results.map((result, index) => (
                  <Accordion key={index} sx={{ mb: 1 }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="body1">
                          Image {index + 1}
                        </Typography>
                        <Chip
                          label={`${result.num_faces} face${result.num_faces !== 1 ? 's' : ''}`}
                          size="small"
                          color={result.num_faces > 0 ? 'primary' : 'default'}
                        />
                        {selectedFiles[index] && (
                          <Typography variant="caption" color="textSecondary">
                            {selectedFiles[index].name}
                          </Typography>
                        )}
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      {result.predictions.length > 0 ? (
                        result.predictions.map((pred, predIndex) => (
                          <Paper
                            key={predIndex}
                            sx={{
                              p: 2,
                              mb: 1,
                              border: `1px solid ${getEmotionColor(pred.emotion)}`,
                            }}
                          >
                            <Typography 
                              variant="h6" 
                              sx={{ color: getEmotionColor(pred.emotion) }}
                            >
                              {pred.emotion.charAt(0).toUpperCase() + pred.emotion.slice(1)}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              Confidence: {(pred.confidence * 100).toFixed(1)}% • 
                              Face {predIndex + 1}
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
                          </Paper>
                        ))
                      ) : (
                        <Typography color="textSecondary">
                          No faces detected in this image
                        </Typography>
                      )}
                    </AccordionDetails>
                  </Accordion>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Instructions */}
          {selectedFiles.length === 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Batch Processing Benefits
                </Typography>
                
                <Typography variant="body2" component="div" sx={{ '& li': { mb: 1 } }}>
                  <ul>
                    <li>Process multiple images simultaneously for efficiency</li>
                    <li>Compare emotions across different images</li>
                    <li>Get aggregate statistics for your image set</li>
                    <li>Export results for further analysis</li>
                    <li>Ideal for research and large-scale analysis</li>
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

export default BatchAnalysis;