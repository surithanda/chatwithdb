/**
 * SQL Query Validator
 * Validates and sanitizes SQL queries to prevent SQL injection
 */
export class QueryValidator {
  /**
   * Validate SQL query for safety
   * @param {string} sql - SQL query to validate
   * @returns {Object} Validation result with isValid and error message
   */
  static validate(sql) {
    if (!sql || typeof sql !== 'string') {
      return {
        isValid: false,
        error: 'SQL query must be a non-empty string'
      };
    }

    const trimmedSQL = sql.trim().toUpperCase();

    // Check for dangerous operations
    const dangerousKeywords = [
      'DROP', 'DELETE', 'UPDATE', 'INSERT', 'ALTER', 'CREATE', 'TRUNCATE',
      'EXEC', 'EXECUTE', 'GRANT', 'REVOKE', 'SHUTDOWN', 'KILL'
    ];

    for (const keyword of dangerousKeywords) {
      if (trimmedSQL.includes(keyword)) {
        return {
          isValid: false,
          error: `Dangerous SQL operation detected: ${keyword}. Only SELECT queries are allowed.`
        };
      }
    }

    // Must start with SELECT
    if (!trimmedSQL.startsWith('SELECT')) {
      return {
        isValid: false,
        error: 'Only SELECT queries are allowed'
      };
    }

    // Check for suspicious patterns
    const suspiciousPatterns = [
      /;\s*DROP/i,
      /;\s*DELETE/i,
      /;\s*UPDATE/i,
      /UNION.*SELECT/i,
      /--/,
      /\/\*/,
      /xp_cmdshell/i,
      /sp_executesql/i
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(sql)) {
        return {
          isValid: false,
          error: 'Suspicious SQL pattern detected'
        };
      }
    }

    return {
      isValid: true,
      error: null
    };
  }

  /**
   * Clean SQL query (remove comments, extra whitespace)
   * @param {string} sql - SQL query to clean
   * @returns {string} Cleaned SQL query
   */
  static clean(sql) {
    if (!sql) return '';

    // Remove SQL comments
    let cleaned = sql.replace(/--.*$/gm, '');
    cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, '');

    // Normalize whitespace
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    return cleaned;
  }

  /**
   * Extract table names from SQL query
   * @param {string} sql - SQL query
   * @returns {Array<string>} Array of table names
   */
  static extractTables(sql) {
    const tableRegex = /FROM\s+`?(\w+)`?|JOIN\s+`?(\w+)`?/gi;
    const tables = new Set();
    let match;

    while ((match = tableRegex.exec(sql)) !== null) {
      if (match[1]) tables.add(match[1]);
      if (match[2]) tables.add(match[2]);
    }

    return Array.from(tables);
  }
}

export default QueryValidator;

