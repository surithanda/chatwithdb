import { QueryGenerator } from '../query/generator.js';
import { executeQuery } from '../database/connection.js';
import { ResponseFormatter } from '../utils/response-formatter.js';
import AIFactory from '../ai/ai-factory.js';
import config from '../../config/config.js';

/**
 * Search Service
 * Orchestrates schema parsing, AI query generation, and database execution
 */
export class SearchService {
  constructor(aiProviderType = null) {
    this.queryGenerator = new QueryGenerator(aiProviderType ? AIFactory.createProvider(aiProviderType) : null);
  }

  /**
   * Search profiles using natural language query
   * @param {string} naturalLanguageQuery - User's natural language query
   * @param {string} providerType - Optional AI provider type override
   * @returns {Promise<Object>} Search results with profiles and metadata
   */
  async search(naturalLanguageQuery, providerType = null) {
    const startTime = Date.now();

    try {
      // Generate SQL query from natural language
      const queryResult = await this.queryGenerator.generateSQL(
        naturalLanguageQuery,
        providerType
      );

      // Execute the generated SQL query (if database connection is enabled)
      if (config.database.enableConnection) {
        const dbResults = await executeQuery(queryResult.sql);

        // Format the response
        const executionTime = Date.now() - startTime;
        const formattedResponse = ResponseFormatter.formatSearchResponse(dbResults, {
          originalQuery: naturalLanguageQuery,
          generatedSQL: queryResult.sql,
          provider: queryResult.provider,
          executionTime: `${executionTime}ms`
        });

        return formattedResponse;
      } else {
        // Database connection disabled - return generated SQL query
        const executionTime = Date.now() - startTime;
        return {
          success: true,
          message: 'Query generated successfully (database connection disabled)',
          data: {
            sql: queryResult.sql,
            profiles: [],
            count: 0
          },
          metadata: {
            originalQuery: naturalLanguageQuery,
            generatedSQL: queryResult.sql,
            provider: queryResult.provider,
            executionTime: `${executionTime}ms`,
            executed: false,
            note: 'Database connection is disabled. Set DB_ENABLE_CONNECTION=true to execute queries.'
          }
        };
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      throw {
        ...error,
        executionTime: `${executionTime}ms`
      };
    }
  }

  /**
   * Get search service instance (factory method)
   * @param {string} providerType - Optional AI provider type
   * @returns {SearchService} Search service instance
   */
  static getInstance(providerType = null) {
    return new SearchService(providerType);
  }
}

export default SearchService;

