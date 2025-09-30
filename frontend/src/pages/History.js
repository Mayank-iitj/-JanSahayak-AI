/**
 * History Page Component
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  TablePagination,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
} from '@mui/material';
import {
  Visibility as ViewIcon,
  Download as ExportIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';

import apiService from '../services/api';

const History = ({ sessionId, isConnected, onError }) => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadPredictions();
  }, [page, rowsPerPage, sessionId, isConnected]);

  const loadPredictions = async () => {
    if (!isConnected) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const offset = page * rowsPerPage;
      const data = await apiService.getPredictions(rowsPerPage, offset, sessionId);
      
      setPredictions(data || []);
      setTotalCount(data ? data.length + offset : 0); // Approximate total
      
    } catch (err) {
      console.error('Error loading predictions:', err);
      setError('Failed to load prediction history');
      onError('History loading failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewDetails = async (predictionId) => {
    try {
      const prediction = await apiService.getPrediction(predictionId);
      setSelectedPrediction(prediction);
      setDetailDialogOpen(true);
    } catch (err) {
      onError('Failed to load prediction details');
    }
  };

  const handleCloseDialog = () => {
    setDetailDialogOpen(false);
    setSelectedPrediction(null);
  };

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

  const formatSourceType = (sourceType) => {
    const types = {
      upload: 'Image Upload',
      webcam: 'Live Detection',
      batch_upload: 'Batch Analysis',
      api: 'API Call',
    };
    return types[sourceType] || sourceType;
  };

  const exportToCSV = () => {
    const headers = [
      'ID',
      'Timestamp',
      'Faces Detected',
      'Emotions',
      'Confidence Scores',
      'Source',
      'Processing Time (ms)',
      'Detection Method'
    ];

    const csvData = predictions.map(pred => [
      pred.id,
      pred.timestamp,
      pred.num_faces,
      pred.emotions.join('; '),
      pred.confidence_scores.map(c => (c * 100).toFixed(1) + '%').join('; '),
      formatSourceType(pred.source_type),
      pred.processing_time ? (pred.processing_time * 1000).toFixed(0) : '',
      pred.detection_method
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `emotion_predictions_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  if (loading && predictions.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Prediction History
        </Typography>
        
        {predictions.length > 0 && (
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={exportToCSV}
          >
            Export CSV
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {predictions.length === 0 && !loading ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No prediction history available
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Start using the emotion recognition features to see your history here.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Faces</TableCell>
                  <TableCell>Emotions</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Processing Time</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {predictions.map((prediction) => (
                  <TableRow key={prediction.id} hover>
                    <TableCell>{prediction.id}</TableCell>
                    <TableCell>
                      {prediction.timestamp 
                        ? format(new Date(prediction.timestamp), 'MMM dd, yyyy HH:mm:ss')
                        : 'N/A'
                      }
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={prediction.num_faces} 
                        size="small"
                        color={prediction.num_faces > 0 ? 'primary' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {prediction.emotions.slice(0, 3).map((emotion, index) => (
                          <Chip
                            key={index}
                            label={emotion}
                            size="small"
                            sx={{
                              backgroundColor: getEmotionColor(emotion),
                              color: 'white',
                              fontSize: '0.75rem',
                            }}
                          />
                        ))}
                        {prediction.emotions.length > 3 && (
                          <Chip
                            label={`+${prediction.emotions.length - 3} more`}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={formatSourceType(prediction.source_type)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      {prediction.processing_time 
                        ? `${(prediction.processing_time * 1000).toFixed(0)}ms`
                        : 'N/A'
                      }
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        startIcon={<ViewIcon />}
                        onClick={() => handleViewDetails(prediction.id)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          
          <TablePagination
            component="div"
            count={-1} // Unknown total count
            page={page}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={[5, 10, 25, 50]}
            labelDisplayedRows={({ from, to }) => `${from}–${to}`}
          />
        </Card>
      )}

      {/* Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Prediction Details - ID {selectedPrediction?.id}
        </DialogTitle>
        <DialogContent>
          {selectedPrediction && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  General Information
                </Typography>
                <Box sx={{ '& > *': { mb: 1 } }}>
                  <Typography>
                    <strong>Timestamp:</strong> {' '}
                    {selectedPrediction.timestamp 
                      ? format(new Date(selectedPrediction.timestamp), 'MMM dd, yyyy HH:mm:ss')
                      : 'N/A'
                    }
                  </Typography>
                  <Typography>
                    <strong>Source:</strong> {formatSourceType(selectedPrediction.source_type)}
                  </Typography>
                  <Typography>
                    <strong>Detection Method:</strong> {selectedPrediction.detection_method}
                  </Typography>
                  <Typography>
                    <strong>Processing Time:</strong> {' '}
                    {selectedPrediction.processing_time 
                      ? `${(selectedPrediction.processing_time * 1000).toFixed(0)}ms`
                      : 'N/A'
                    }
                  </Typography>
                  <Typography>
                    <strong>Faces Detected:</strong> {selectedPrediction.num_faces}
                  </Typography>
                </Box>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Face Detection Results
                </Typography>
                {selectedPrediction.face_boxes && selectedPrediction.face_boxes.length > 0 ? (
                  selectedPrediction.face_boxes.map((bbox, index) => (
                    <Paper key={index} sx={{ p: 2, mb: 1 }}>
                      <Typography variant="subtitle2">
                        Face {index + 1}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Position: ({bbox[0]}, {bbox[1]})
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Size: {bbox[2]} × {bbox[3]} pixels
                      </Typography>
                    </Paper>
                  ))
                ) : (
                  <Typography color="textSecondary">
                    No face detection data available
                  </Typography>
                )}
              </Grid>
              
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Emotion Predictions
                </Typography>
                {selectedPrediction.emotions && selectedPrediction.emotions.length > 0 ? (
                  <Grid container spacing={2}>
                    {selectedPrediction.emotions.map((emotion, index) => (
                      <Grid item xs={12} sm={6} md={4} key={index}>
                        <Paper 
                          sx={{ 
                            p: 2, 
                            border: `2px solid ${getEmotionColor(emotion)}`,
                            textAlign: 'center'
                          }}
                        >
                          <Typography 
                            variant="h6" 
                            sx={{ color: getEmotionColor(emotion) }}
                          >
                            {emotion.charAt(0).toUpperCase() + emotion.slice(1)}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            Face {index + 1}
                          </Typography>
                          {selectedPrediction.confidence_scores && selectedPrediction.confidence_scores[index] && (
                            <Typography variant="h6">
                              {(selectedPrediction.confidence_scores[index] * 100).toFixed(1)}%
                            </Typography>
                          )}
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Typography color="textSecondary">
                    No emotion predictions available
                  </Typography>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default History;