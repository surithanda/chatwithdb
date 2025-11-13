import express from 'express';
import config from '../config/config.js';
import searchRoutes from './routes/search-routes.js';
import { testConnection } from './database/connection.js';
import { ResponseFormatter } from './utils/response-formatter.js';

const app = express();

// Debug: Log app initialization
console.log('[DEBUG] Initializing Express application...');

// Middleware
console.log('[DEBUG] Setting up middleware...');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (enhanced for debugging)
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  
  // Debug: Log request details in development
  if (config.server.env === 'development') {
    console.log(`[DEBUG] Request Headers:`, {
      'content-type': req.headers['content-type'],
      'user-agent': req.headers['user-agent'],
      'x-api-key': req.headers['x-api-key'] ? '***' : 'not provided'
    });
    
    if (Object.keys(req.query).length > 0) {
      console.log(`[DEBUG] Query Params:`, req.query);
    }
    
    if (req.body && Object.keys(req.body).length > 0) {
      const bodyPreview = JSON.stringify(req.body).substring(0, 200);
      console.log(`[DEBUG] Request Body (preview):`, bodyPreview + (JSON.stringify(req.body).length > 200 ? '...' : ''));
    }
  }
  
  next();
});

// Health check endpoint (no auth required)
app.get('/health', async (req, res) => {
  console.log('[DEBUG] Health check endpoint called');
  try {
    if (config.database.enableConnection) {
      const dbConnected = await testConnection();
      console.log(`[DEBUG] Database connection status: ${dbConnected ? 'connected' : 'disconnected'}`);
      res.status(200).json({
        success: true,
        message: 'API is healthy',
        database: dbConnected ? 'connected' : 'disconnected',
        connectionEnabled: true,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(200).json({
        success: true,
        message: 'API is healthy (database connection disabled)',
        database: 'disabled',
        connectionEnabled: false,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('[DEBUG] Health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// API routes
console.log('[DEBUG] Registering API routes...');
app.use('/api', searchRoutes);
console.log('[DEBUG] API routes registered at /api');

// Root endpoint
app.get('/', (req, res) => {
  console.log('[DEBUG] Root endpoint accessed');
  res.json({
    message: 'AI-Powered Database Search API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      search: 'POST /api/search',
      documentation: 'See README.md for API documentation'
    }
  });
});

// 404 handler
app.use((req, res) => {
  console.warn(`[DEBUG] 404 - Endpoint not found: ${req.method} ${req.path}`);
  res.status(404).json(
    ResponseFormatter.formatErrorResponse(
      new Error('Endpoint not found'),
      { code: 'NOT_FOUND', path: req.path }
    )
  );
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[DEBUG] Unhandled error occurred:');
  console.error('[DEBUG] Error message:', err.message);
  console.error('[DEBUG] Error stack:', err.stack);
  console.error('[DEBUG] Request path:', req.path);
  console.error('[DEBUG] Request method:', req.method);
  
  if (config.server.env === 'development') {
    console.error('[DEBUG] Full error object:', err);
  }
  
  res.status(err.status || 500).json(
    ResponseFormatter.formatErrorResponse(
      err,
      { code: 'INTERNAL_SERVER_ERROR' }
    )
  );
});

// Start server
const PORT = config.server.port;

console.log('[DEBUG] Starting server...');
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`[DEBUG] Server running on port ${PORT}`);
  console.log(`[DEBUG] Environment: ${config.server.env}`);
  console.log(`[DEBUG] AI Provider: ${config.ai.provider}`);
  console.log(`[DEBUG] Server URL: http://localhost:${PORT}`);
  console.log('='.repeat(50));
  
  // Test database connection on startup (if enabled)
  if (config.database.enableConnection) {
    console.log('[DEBUG] Testing database connection...');
    testConnection().then(connected => {
      if (connected) {
        console.log('[DEBUG] Database connection: OK');
      } else {
        console.warn('[DEBUG] Database connection: FAILED - Please check your database configuration');
      }
    }).catch(error => {
      console.error('[DEBUG] Database connection test error:', error);
    });
  } else {
    console.log('[DEBUG] Database connection is DISABLED - Query generation and validation only');
    console.log('[DEBUG] Set DB_ENABLE_CONNECTION=true to enable database operations');
  }
});

export default app;

