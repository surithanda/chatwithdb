/**
 * Base class for AI providers
 * All AI providers must extend this class and implement the generateSQL method
 */
export class BaseAIProvider {
  constructor(config) {
    this.config = config;
  }

  /**
   * Generate SQL query from natural language query and schema context
   * @param {string} naturalLanguageQuery - User's natural language query
   * @param {string} schemaContext - Database schema context
   * @returns {Promise<string>} Generated SQL query
   */
  async generateSQL(naturalLanguageQuery, schemaContext) {
    throw new Error('generateSQL method must be implemented by subclass');
  }

  /**
   * Validate that the provider is properly configured
   * @returns {boolean} True if configured correctly
   */
  isConfigured() {
    throw new Error('isConfigured method must be implemented by subclass');
  }
}

export default BaseAIProvider;

