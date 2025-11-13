import { SchemaParser } from '../database/schema-parser.js';
import { QueryValidator } from './validator.js';
import AIFactory from '../ai/ai-factory.js';

/**
 * Query Generator
 * Generates SQL queries from natural language using AI
 */
export class QueryGenerator {
  constructor(aiProvider = null) {
    this.schemaParser = new SchemaParser();
    this.aiProvider = aiProvider || AIFactory.getDefaultProvider();
    this.schemaContext = null;
  }

  /**
   * Get schema context (cached after first load)
   */
  _getSchemaContext() {
    if (!this.schemaContext) {
      this.schemaContext = this.schemaParser.getSchemaForPrompt();
    }
    return this.schemaContext;
  }

  /**
   * Generate SQL query from natural language
   * @param {string} naturalLanguageQuery - User's natural language query
   * @param {string} providerType - Optional AI provider type override
   * @returns {Promise<Object>} Generated SQL query and metadata
   */
  async generateSQL(naturalLanguageQuery, providerType = null) {
    if (!naturalLanguageQuery || typeof naturalLanguageQuery !== 'string') {
      throw new Error('Natural language query must be a non-empty string');
    }

    // Use specified provider or default
    const provider = providerType 
      ? AIFactory.createProvider(providerType)
      : this.aiProvider;

    if (!provider.isConfigured()) {
      throw new Error('AI provider is not properly configured. Please check your API keys.');
    }

    // Get schema context
    const schemaContext = this._getSchemaContext();

    // Generate SQL using AI
    let generatedSQL;
    try {
      generatedSQL = await provider.generateSQL(naturalLanguageQuery, schemaContext);
      console.log("Generated SQL: ", generatedSQL);
    } catch (error) {
      throw new Error(`Failed to generate SQL query: ${error.message}`);
    }

    // Clean the SQL
    const cleanedSQL = QueryValidator.clean(generatedSQL);

    // Validate the SQL
    const validation = QueryValidator.validate(cleanedSQL);
    if (!validation.isValid) {
      throw new Error(`Generated SQL query is invalid: ${validation.error}`);
    }

    return {
      sql: cleanedSQL,
      originalQuery: naturalLanguageQuery,
      provider: providerType || 'default',
      validated: true
    };
  }

  /**
   * Build a comprehensive query that includes all profile-related data
   * This method can be used to enhance the AI-generated query
   * @param {string} baseSQL - Base SQL query from AI
   * @returns {string} Enhanced SQL query
   */
  enhanceQueryWithRelatedData(baseSQL) {
    // This is a helper method that can enhance queries
    // For now, we rely on AI to generate complete queries
    // This can be extended to add default JOINs if needed
    return baseSQL;
  }

  /**
   * Clear schema cache (useful for testing)
   */
  clearSchemaCache() {
    this.schemaContext = null;
    this.schemaParser.clearCache();
  }
}

export default QueryGenerator;

