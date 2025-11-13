import { executeQueryOne } from '../database/connection.js';
import config from '../../config/config.js';
import { ResponseFormatter } from '../utils/response-formatter.js';

/**
 * Authentication middleware
 * Validates API key from request headers
 */
export async function authenticateAPIKey(req, res, next) {

  // Get the API key from the request headers
  const apiKey = req.headers[config.auth.apiKeyHeader.toLowerCase()] || 
                 req.headers['x-api-key'] ||
                 req.query.apiKey;

  // If the API key is not provided, return an error
  if (!apiKey) {
    return res.status(401).json(
      ResponseFormatter.formatErrorResponse(
        new Error('API key is required'),
        { code: 'MISSING_API_KEY' }
      )
    );
  }

  try {
    // If database connection is disabled, validate API key from .env
    if (!config.database.enableConnection) {
      const expectedApiKey = config.auth.hardcodedApiKey;
      console.log('[INFO] API Key = ' + expectedApiKey + ' validating API key from .env');
      // Validate API key against the value from .env
      if (apiKey !== expectedApiKey) {
        return res.status(401).json(
          ResponseFormatter.formatErrorResponse(
            new Error('Invalid or inactive API key'),
            { code: 'INVALID_API_KEY' }
          )
        );
      }
      
      console.log('[INFO] Database connection disabled - validating API key from .env');
      req.apiClient = {
        id: null,
        partnerName: 'Test Client',
        partnerId: null,
        apiKey: apiKey
      };
      return next();
    }

    // Query the api_clients table to validate the API key.
    const client = await executeQueryOne(
      'SELECT id, partner_name, is_active, partner_id FROM api_clients WHERE api_key = ? AND is_active = 1',
      [apiKey]
    );

    // If the API key is not found, return an error
    if (!client) {
      return res.status(401).json(
        ResponseFormatter.formatErrorResponse(
          new Error('Invalid or inactive API key'),
          { code: 'INVALID_API_KEY' }
        )
      );
    }

    // Attach client info to request for use in routes
    req.apiClient = {
      id: client.id,
      partnerName: client.partner_name,
      partnerId: client.partner_id,
      apiKey: apiKey
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json(
      ResponseFormatter.formatErrorResponse(
        new Error('Authentication service error'),
        { code: 'AUTH_ERROR' }
      )
    );
  }
}

export default authenticateAPIKey;

