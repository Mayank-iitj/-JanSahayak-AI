/**
 * Main App Component for Emotion Recognition Platform
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, Alert, Snackbar } from '@mui/material';

// Components
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import LiveDetection from './pages/LiveDetection';
import ImageUpload from './pages/ImageUpload';
import BatchAnalysis from './pages/BatchAnalysis';
import Statistics from './pages/Statistics';
import History from './pages/History';

// Services
import apiService from './services/api';

// Theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
  },
});

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);

      // Check API health
      const healthStatus = await apiService.healthCheck();
      setIsConnected(healthStatus.status === 'healthy');

      // Create or restore session
      let currentSessionId = apiService.getSessionId();
      if (!currentSessionId) {
        const sessionData = await apiService.createSession();
        currentSessionId = sessionData.session_id;
      }
      setSessionId(currentSessionId);

      setError(null);
    } catch (err) {
      console.error('App initialization failed:', err);
      setError('Failed to connect to emotion recognition service');
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  const handleError = (message) => {
    setError(message);
  };

  const handleCloseError = () => {
    setError(null);
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="100vh"
          flexDirection="column"
        >
          <div>Loading Emotion Recognition Platform...</div>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navigation isConnected={isConnected} sessionId={sessionId} />
          
          <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
            {!isConnected && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Connection to emotion recognition service is not available. Some features may not work.
              </Alert>
            )}
            
            <Routes>
              <Route 
                path="/" 
                element={
                  <Dashboard 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
              <Route 
                path="/live" 
                element={
                  <LiveDetection 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
              <Route 
                path="/upload" 
                element={
                  <ImageUpload 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
              <Route 
                path="/batch" 
                element={
                  <BatchAnalysis 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
              <Route 
                path="/statistics" 
                element={
                  <Statistics 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
              <Route 
                path="/history" 
                element={
                  <History 
                    sessionId={sessionId} 
                    isConnected={isConnected}
                    onError={handleError}
                  />
                } 
              />
            </Routes>
          </Box>

          {/* Error Snackbar */}
          <Snackbar
            open={!!error}
            autoHideDuration={6000}
            onClose={handleCloseError}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert onClose={handleCloseError} severity="error" sx={{ width: '100%' }}>
              {error}
            </Alert>
          </Snackbar>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;