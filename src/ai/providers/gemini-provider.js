import { GoogleGenerativeAI } from '@google/generative-ai';
import { BaseAIProvider } from './base-provider.js';

/**
 * Google Gemini provider for SQL generation
 */
export class GeminiProvider extends BaseAIProvider {
  constructor(config) {
    super(config);
    this.genAI = new GoogleGenerativeAI(config.apiKey);
    this.model = config.model || 'gemini-pro';
  }

  /**
   * Check if Gemini is properly configured
   */
  isConfigured() {
    return !!this.config.apiKey && this.config.apiKey !== '';
  }

  /**
   * Generate SQL query using Gemini
   */
  async generateSQL(naturalLanguageQuery, schemaContext) {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key is not configured');
    }

    const prompt = this._buildPrompt(naturalLanguageQuery, schemaContext);

    try {
      const model = this.genAI.getGenerativeModel({ model: this.model });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      
      // Log token usage
      const usageMetadata = response.usageMetadata || result.response?.usageMetadata || result.usageMetadata;
      if (usageMetadata) {
        const { promptTokenCount, candidatesTokenCount, totalTokenCount } = usageMetadata;
        console.log(`[Gemini Token Usage] Prompt: ${promptTokenCount}, Completion: ${candidatesTokenCount}, Total: ${totalTokenCount}`);
      }
      
      const sqlQuery = response.text().trim();
      
      // Extract SQL from markdown code blocks if present
      return this._extractSQLFromResponse(sqlQuery);
    } catch (error) {
      console.error('Gemini API error:', error);
      throw new Error(`Failed to generate SQL: ${error.message}`);
    }
  }

  /**
   * Build complete prompt for Gemini
   */
  _buildPrompt(naturalLanguageQuery, schemaContext) {
    return `You are an expert SQL query generator for MySQL databases. Your task is to convert natural language queries into accurate, safe SQL queries.

Rules:
1. Generate ONLY valid MySQL SELECT queries
2. Do NOT include any destructive operations (DELETE, UPDATE, DROP, etc.)
3. Always use parameterized queries or safe string handling
4. Include proper JOINs when querying related tables
5. Use appropriate WHERE clauses for filtering
6. Return only the SQL query, no explanations unless requested
7. For profile searches, always join with profile_personal as the main table
8. When filtering by lookup values (like gender, education), you may need to join with lookup_table or use the numeric IDs directly
9. For age calculations, use birth_date and calculate age: YEAR(CURDATE()) - YEAR(birth_date)
10. Always filter out inactive or deleted records (is_active = 1, is_deleted IS NULL or is_deleted = 0)

Common mappings:
- "male" or "Male" -> gender = 1
- "female" or "Female" -> gender = 2
- "PG" or "post graduate" -> education_level in lookup_table where category = 'Education' and name contains 'PG' or 'Post Graduate'
- "USA" or "United States" -> country_id = (SELECT country_id FROM country WHERE country_name = 'United States' OR country_code_2 = 'US')
- "parents" -> profile_family_reference where reference_type indicates parent
- "siblings" -> profile_family_reference where reference_type indicates sibling

Database Schema:
${schemaContext}

Natural Language Query:
${naturalLanguageQuery}

Generate a MySQL SELECT query that retrieves profile information matching the above query. Include all relevant related data from joined tables (education, employment, family, address, etc.). Return the complete SQL query in a code block or as plain text.`;
  }

  /**
   * Extract SQL from response (handles markdown code blocks)
   */
  _extractSQLFromResponse(response) {
    // Remove markdown code blocks if present
    const sqlBlockMatch = response.match(/```(?:sql)?\s*([\s\S]*?)```/);
    if (sqlBlockMatch) {
      return sqlBlockMatch[1].trim();
    }
    
    // If no code block, return the response as-is
    return response.trim();
  }
}

export default GeminiProvider;

