import express from 'express';
import Joi from 'joi';
import { SearchService } from '../services/search-service.js';
import { ResponseFormatter } from '../utils/response-formatter.js';
import { authenticateAPIKey } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rate-limit.js';

const router = express.Router();

// Request validation schema
const searchRequestSchema = Joi.object({
  query: Joi.string().required().min(1).max(1000)
    .messages({
      'string.empty': 'Query cannot be empty',
      'string.max': 'Query must be less than 1000 characters'
    }),
  provider: Joi.string().valid('openai', 'gemini').optional()
    .messages({
      'any.only': 'Provider must be either "openai" or "gemini"'
    })
});

// Apply authentication and rate limiting to all routes
//router.use(authenticateAPIKey);
router.use(createRateLimiter());

/**
 * POST /api/search
 * Search profiles using natural language query
 */
router.post('/search', async (req, res) => {
  try {
    // Validate request body
    const { error, value } = searchRequestSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json(
        ResponseFormatter.formatErrorResponse(
          new Error(error.details[0].message),
          { code: 'VALIDATION_ERROR', details: error.details }
        )
      );
    }

    const { query, provider } = value;
    
    // Create search service instance
    const searchService = new SearchService(provider);

    // Perform search
    const results = await searchService.search(query, provider);
    console.log("Results: ", results);
    // Return results
    return res.status(200).json(results);
  } catch (err) {
    console.error('Search error:', err);
    
    // Handle different error types
    if (err.message && err.message.includes('not configured')) {
      return res.status(503).json(
        ResponseFormatter.formatErrorResponse(
          err,
          { code: 'AI_PROVIDER_NOT_CONFIGURED' }
        )
      );
    }

    if (err.message && err.message.includes('invalid')) {
      return res.status(400).json(
        ResponseFormatter.formatErrorResponse(
          err,
          { code: 'INVALID_QUERY' }
        )
      );
    }

    // Generic error
    return res.status(500).json(
      ResponseFormatter.formatErrorResponse(
        err,
        { code: 'SEARCH_ERROR' }
      )
    );
  }
});

/**
 * GET /api/search/health
 * Health check endpoint (no auth required for health checks)
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Search API is healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;

