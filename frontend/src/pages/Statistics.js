/**
 * Statistics Page Component
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

import apiService from '../services/api';

const Statistics = ({ sessionId, isConnected, onError }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState(7);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStatistics();
  }, [timeRange, sessionId, isConnected]);

  const loadStatistics = async () => {
    if (!isConnected) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const data = await apiService.getStatistics(timeRange, sessionId);
      setStats(data);
      
    } catch (err) {
      console.error('Error loading statistics:', err);
      setError('Failed to load statistics');
      onError('Statistics loading failed: ' + err.message);
    } finally {
      setLoading(false);
    }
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

  const formatEmotionData = () => {
    if (!stats || !stats.emotion_distribution) return [];
    
    return Object.entries(stats.emotion_distribution).map(([emotion, count]) => ({
      emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
      count,
      color: getEmotionColor(emotion),
    }));
  };

  const formatDailyData = () => {
    if (!stats || !stats.daily_stats) return [];
    
    return stats.daily_stats
      .slice()
      .reverse()
      .map(day => ({
        date: format(new Date(day.date), 'MMM dd'),
        predictions: day.total_predictions,
        faces: day.total_faces,
        confidence: day.avg_confidence * 100,
        ...day.emotion_counts,
      }));
  };

  const emotionData = formatEmotionData();
  const dailyData = formatDailyData();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !stats) {
    return (
      <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
        <Typography variant="h4" gutterBottom>
          Statistics Dashboard
        </Typography>
        
        <Alert severity="warning">
          {error || 'No statistics data available. Start using the platform to see analytics.'}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Statistics Dashboard
        </Typography>
        
        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <MenuItem value={1}>Last Day</MenuItem>
            <MenuItem value={7}>Last Week</MenuItem>
            <MenuItem value={30}>Last Month</MenuItem>
            <MenuItem value={90}>Last 3 Months</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Overview Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" color="primary">
                {stats.total_predictions}
              </Typography>
              <Typography color="textSecondary">
                Total Predictions
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" color="primary">
                {Object.values(stats.emotion_distribution).reduce((a, b) => a + b, 0)}
              </Typography>
              <Typography color="textSecondary">
                Faces Analyzed
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" color="primary">
                {(stats.average_confidence * 100).toFixed(1)}%
              </Typography>
              <Typography color="textSecondary">
                Avg. Confidence
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h3" color="primary">
                {Object.keys(stats.emotion_distribution).length}
              </Typography>
              <Typography color="textSecondary">
                Emotion Types
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Emotion Distribution Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Emotion Distribution
              </Typography>
              
              {emotionData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={emotionData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="emotion" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8884d8">
                      {emotionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Typography color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                  No emotion data available
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Emotion Pie Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Emotion Breakdown
              </Typography>
              
              {emotionData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={emotionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ emotion, count, percent }) => 
                        `${emotion}: ${count} (${(percent * 100).toFixed(0)}%)`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {emotionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Typography color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                  No emotion data available
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Daily Predictions Trend */}
        {dailyData.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Daily Activity Trend
                </Typography>
                
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="predictions" 
                      stroke="#1976d2" 
                      strokeWidth={2}
                      name="Predictions"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="faces" 
                      stroke="#2e7d32" 
                      strokeWidth={2}
                      name="Faces"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Confidence Trend */}
        {dailyData.length > 0 && (
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Average Confidence Trend
                </Typography>
                
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${value.toFixed(1)}%`, 'Confidence']} />
                    <Line 
                      type="monotone" 
                      dataKey="confidence" 
                      stroke="#ed6c02" 
                      strokeWidth={2}
                      name="Avg. Confidence (%)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Top Emotions List */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Most Detected Emotions
              </Typography>
              
              {emotionData.length > 0 ? (
                emotionData
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 5)
                  .map((emotion, index) => (
                    <Paper
                      key={emotion.emotion}
                      sx={{
                        p: 2,
                        mb: 1,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        border: `2px solid ${emotion.color}`,
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Typography variant="h6">#{index + 1}</Typography>
                        <Typography 
                          variant="h6" 
                          sx={{ color: emotion.color }}
                        >
                          {emotion.emotion}
                        </Typography>
                      </Box>
                      <Typography variant="h5">
                        {emotion.count}
                      </Typography>
                    </Paper>
                  ))
              ) : (
                <Typography color="textSecondary">
                  No emotion data available
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Summary Statistics */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Summary Statistics
              </Typography>
              
              <Box sx={{ '& > *': { mb: 2 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography>Total Sessions:</Typography>
                  <Typography variant="h6">
                    {stats.daily_stats ? stats.daily_stats.length : 0}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography>Average Predictions per Day:</Typography>
                  <Typography variant="h6">
                    {stats.daily_stats && stats.daily_stats.length > 0 
                      ? (stats.total_predictions / stats.daily_stats.length).toFixed(1)
                      : '0'
                    }
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography>Most Common Emotion:</Typography>
                  <Typography variant="h6" sx={{ 
                    color: emotionData.length > 0 
                      ? getEmotionColor(emotionData.sort((a, b) => b.count - a.count)[0]?.emotion?.toLowerCase())
                      : 'inherit'
                  }}>
                    {emotionData.length > 0 
                      ? emotionData.sort((a, b) => b.count - a.count)[0]?.emotion
                      : 'None'
                    }
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography>Time Range:</Typography>
                  <Typography variant="h6">
                    {timeRange === 1 ? 'Last Day' :
                     timeRange === 7 ? 'Last Week' :
                     timeRange === 30 ? 'Last Month' :
                     'Last 3 Months'}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Statistics;