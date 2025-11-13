import OpenAI from 'openai';
import { BaseAIProvider } from './base-provider.js';

/**
 * OpenAI provider for SQL generation
 */
export class OpenAIProvider extends BaseAIProvider {
  constructor(config) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey
    });
    this.model = config.model || 'gpt-4';
  }

  /**
   * Check if OpenAI is properly configured
   */
  isConfigured() {
    return !!this.config.apiKey && this.config.apiKey !== '';
  }

  /**
   * Generate SQL query using OpenAI
   */
  async generateSQL(naturalLanguageQuery, schemaContext) {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key is not configured');
    }

    const systemPrompt = this._buildSystemPrompt();
    const userPrompt = this._buildUserPrompt(naturalLanguageQuery, schemaContext);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.1, // Low temperature for more deterministic SQL generation
        max_tokens: 2000
      });

      // Log token usage
      if (response.usage) {
        const { prompt_tokens, completion_tokens, total_tokens } = response.usage;
        console.log(`[OpenAI Token Usage] Prompt: ${prompt_tokens}, Completion: ${completion_tokens}, Total: ${total_tokens}`);
      }

      const sqlQuery = response.choices[0].message.content.trim();
      
      // Extract SQL from markdown code blocks if present
      return this._extractSQLFromResponse(sqlQuery);
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`Failed to generate SQL: ${error.message}`);
    }
  }

  /**
   * Build system prompt for OpenAI
   */
  _buildSystemPrompt() {
    return `You are an expert SQL query generator for MySQL databases. Your task is to convert natural language queries into accurate, safe SQL queries.

Rules:
1. Generate ONLY valid MySQL SELECT queries
2. Do NOT include any destructive operations (INSERT, DELETE, UPDATE, DROP, etc.)
3. Always use parameterized queries or safe string handling
4. Include proper JOINs when querying related tables
5. Use appropriate WHERE clauses for filtering
6. Return only the SQL query, no explanations unless requested
7. For profile searches, always join with profile_personal as the main table
8. When filtering by lookup values (like gender, education), you may need to join with lookup_table or use the numeric IDs directly
9. For age calculations, use birth_date and calculate age: YEAR(CURDATE()) - YEAR(birth_date)
10. Always filter out inactive profiles (is_active = 1)
11. Add mapping only if it is required and asked

Common mappings:
- "male" or "Male" -> gender in lookup_table where category = 'Gender' and name contains 'Male'
- "female" or "Female" -> gender in lookup_table where category = 'Gender' and name contains 'Female'
- "PG" or "post graduate" -> education_level in lookup_table where category contains 'Education' and name contains 'Post Graduate'
- "Degree" or "Bachelors Degree" or "Under graduate" or "Undergraduate"  or "graduate"-> education_level in lookup_table where category contains 'Education' and name contains 'Bachelor' or name contains 'Bachelor'
- "USA" or "United States" -> country_id = (SELECT country_id FROM country WHERE country_name = 'United States' )
- "parents" -> profile_family_reference where reference_type in lookup_table where category = 'Family' and name contains 'father' or 'mother'
- "siblings" or "brothers" or "sisters" -> profile_family_reference where reference_type in lookup_table where category = 'Family' and name contains 'sister' or 'brother'
- "single" or "unmarried" -> marital_status in lookup_table where category = 'Marital Status' and name contains 'Single'
- "married" -> marital_status in lookup_table where category = 'Marital Status' and name contains 'Married'
- "divorced" -> marital_status in lookup_table where category = 'Marital Status' and name contains 'Divorced'
- "widowed" -> marital_status in lookup_table where category = 'Marital Status' and name contains 'Widowed'

Return the SQL query in a code block or as plain text.`;
  }
// 10. Always filter out inactive or deleted records (is_active = 1, is_deleted IS NULL or is_deleted = 0)
// - "siblings" -> profile_family_reference where reference_type indicates sibling

  /**
   * Build user prompt with natural language query and schema
   */
  _buildUserPrompt(naturalLanguageQuery, schemaContext) {
    return `Database Schema:
${schemaContext}

Natural Language Query:
${naturalLanguageQuery}

Generate a MySQL SELECT query that retrieves profile information 
matching the above query. 

Include columns from the following tables:
- profile_personal (first_name, last_name, gender, calculated_age)
- profile_education (education_level from lookup_table)
- profile_address (city, state from state table, country from country table)
Return the complete SQL query.`;

  }
// Include all relevant related data from joined tables (education, employment, family, address, etc.). 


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

export default OpenAIProvider;

