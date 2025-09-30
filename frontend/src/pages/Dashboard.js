/**
 * Dashboard Page Component
 */

import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  CircularProgress,
  Button,
} from '@mui/material';
import {
  PhotoCamera as LiveIcon,
  CloudUpload as UploadIcon,
  BatchPrediction as BatchIcon,
  Analytics as StatsIcon,
  Face as EmotionIcon,
  TrendingUp as TrendingIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

import apiService from '../services/api';

const Dashboard = ({ sessionId, isConnected, onError }) => {
  const [stats, setStats] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, [sessionId, isConnected]);

  const loadDashboardData = async () => {
    if (!isConnected) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Load statistics and model info in parallel
      const [statsData, modelData] = await Promise.all([
        apiService.getStatistics(7, sessionId).catch(() => null),
        apiService.getModelInfo().catch(() => null),
      ]);

      setStats(statsData);
      setModelInfo(modelData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      onError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Live Detection',
      description: 'Real-time emotion detection from webcam',
      icon: <LiveIcon sx={{ fontSize: 40 }} />,
      color: '#1976d2',
      path: '/live',
    },
    {
      title: 'Upload Image',
      description: 'Analyze emotions from uploaded images',
      icon: <UploadIcon sx={{ fontSize: 40 }} />,
      color: '#2e7d32',
      path: '/upload',
    },
    {
      title: 'Batch Analysis',
      description: 'Process multiple images at once',
      icon: <BatchIcon sx={{ fontSize: 40 }} />,
      color: '#ed6c02',
      path: '/batch',
    },
    {
      title: 'View Statistics',
      description: 'Detailed analytics and trends',
      icon: <StatsIcon sx={{ fontSize: 40 }} />,
      color: '#9c27b0',
      path: '/statistics',
    },
  ];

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

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Welcome to Emotion Recognition Platform
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          Analyze emotions from images and real-time video streams using advanced deep learning
        </Typography>
      </Box>

      {/* System Status */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Box display="flex" alignItems="center" gap={2}>
              <EmotionIcon color={isConnected ? 'primary' : 'disabled'} />
              <Box>
                <Typography variant="h6">
                  System Status
                </Typography>
                <Typography color={isConnected ? 'success.main' : 'error.main'}>
                  {isConnected ? 'Online' : 'Offline'}
                </Typography>
              </Box>
            </Box>
          </Grid>
          
          {modelInfo && (
            <>
              <Grid item xs={12} md={4}>
                <Box>
                  <Typography variant="h6">Model Loaded</Typography>
                  <Typography color="textSecondary">
                    {modelInfo.model_type} ({modelInfo.parameters?.toLocaleString()} params)
                  </Typography>
                </Box>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Box>
                  <Typography variant="h6">Supported Emotions</Typography>
                  <Typography color="textSecondary">
                    {modelInfo.emotion_labels?.length || 7} categories
                  </Typography>
                </Box>
              </Grid>
            </>
          )}
        </Grid>
      </Paper>

      {/* Quick Actions */}
      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Quick Actions
      </Typography>
      
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {quickActions.map((action) => (
          <Grid item xs={12} sm={6} md={3} key={action.title}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 3,
                },
              }}
              onClick={() => navigate(action.path)}
            >
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Box sx={{ color: action.color, mb: 2 }}>
                  {action.icon}
                </Box>
                <Typography variant="h6" gutterBottom>
                  {action.title}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {action.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Recent Statistics */}
      {stats && (
        <>
          <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
            Recent Activity
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <TrendingIcon color="primary" />
                    <Box>
                      <Typography variant="h4">
                        {stats.total_predictions}
                      </Typography>
                      <Typography color="textSecondary">
                        Total Predictions
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <EmotionIcon color="primary" />
                    <Box>
                      <Typography variant="h4">
                        {(stats.average_confidence * 100).toFixed(1)}%
                      </Typography>
                      <Typography color="textSecondary">
                        Average Confidence
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Top Emotion
                  </Typography>
                  {Object.entries(stats.emotion_distribution).length > 0 ? (
                    (() => {
                      const topEmotion = Object.entries(stats.emotion_distribution)
                        .sort(([,a], [,b]) => b - a)[0];
                      return (
                        <Box>
                          <Typography 
                            variant="h5" 
                            sx={{ color: getEmotionColor(topEmotion[0]) }}
                          >
                            {topEmotion[0]}
                          </Typography>
                          <Typography color="textSecondary">
                            {topEmotion[1]} detections
                          </Typography>
                        </Box>
                      );
                    })()
                  ) : (
                    <Typography color="textSecondary">
                      No data available
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      {/* Getting Started */}
      {(!stats || stats.total_predictions === 0) && (
        <Paper sx={{ p: 4, mt: 4, textAlign: 'center' }}>
          <EmotionIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Get Started with Emotion Recognition
          </Typography>
          <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
            Start by uploading an image or using live detection to analyze emotions in real-time.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              startIcon={<LiveIcon />}
              onClick={() => navigate('/live')}
              disabled={!isConnected}
            >
              Start Live Detection
            </Button>
            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => navigate('/upload')}
              disabled={!isConnected}
            >
              Upload Image
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default Dashboard;