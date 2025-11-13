import rateLimit from 'express-rate-limit';
import config from '../../config/config.js';

// Store for tracking requests per API key
const requestCounts = new Map();

// Cleanup old entries every 15 minutes
setInterval(() => {
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  
  for (const [key, data] of requestCounts.entries()) {
    if (now - data.resetTime > windowMs) {
      requestCounts.delete(key);
    }
  }
}, 15 * 60 * 1000);

/**
 * Custom rate limiter that tracks requests per API key
 */
export function createRateLimiter() {
  return async (req, res, next) => {
    const apiKey = req.apiClient?.apiKey || req.headers['x-api-key'] || 'anonymous';
    const now = Date.now();
    const windowMs = config.rateLimit.windowMs;
    const max = config.rateLimit.max;

    // Get or create entry for this API key
    let keyData = requestCounts.get(apiKey);
    
    if (!keyData || (now - keyData.resetTime) > windowMs) {
      // Reset window for this key
      keyData = {
        count: 0,
        resetTime: now
      };
      requestCounts.set(apiKey, keyData);
    }

    // Increment count
    keyData.count++;

    // Set rate limit headers
    const remaining = Math.max(0, max - keyData.count);
    const resetTime = keyData.resetTime + windowMs;
    
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', new Date(resetTime).toISOString());

    // Check if limit exceeded
    if (keyData.count > max) {
      return res.status(429).json({
        success: false,
        error: {
          message: config.rateLimit.message,
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil((resetTime - now) / 1000)
        },
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
}

/**
 * Standard rate limiter (fallback)
 */
export const standardRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: config.rateLimit.message,
  standardHeaders: true,
  legacyHeaders: false
});

export default createRateLimiter;

