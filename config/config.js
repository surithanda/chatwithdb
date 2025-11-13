import dotenv from 'dotenv';

dotenv.config();

export default {
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  database: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'matrimony_services',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableConnection: process.env.DB_ENABLE_CONNECTION !== 'false' // Default to true, set to 'false' to disable
  },
  ai: {
    provider: process.env.AI_PROVIDER || 'openai', // 'openai' or 'gemini'
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4'
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      model: process.env.GEMINI_MODEL || 'gemini-pro'
    }
  },
  auth: {
    apiKeyHeader: process.env.API_KEY_HEADER || 'x-api-key',
    hardcodedApiKey: process.env.HARDCODED_API_KEY || '12343-7890-56789-012345-67890'
  },
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // 50 requests per window per user
    message: 'Too many requests from this API key, please try again later.'
  }
};

