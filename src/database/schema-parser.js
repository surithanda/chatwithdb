import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let schemaCache = null;

/**
 * Parse MySQL schema from SQL dump file
 * Extracts table structures, columns, data types, and relationships
 */
export class SchemaParser {
  constructor(sqlFilePath = null) {
    this.sqlFilePath = sqlFilePath || path.join(__dirname, '../../database/databse.sql');
  }

  /**
   * Parse the SQL file and extract schema information
   * @returns {Object} Schema metadata with tables, columns, and relationships
   */
  parse() {
    if (schemaCache) {
      return schemaCache;
    }

    const sqlContent = fs.readFileSync(this.sqlFilePath, 'utf8');
    const tables = {};
    const relationships = [];

    // Extract CREATE TABLE statements
    const createTableRegex = /CREATE TABLE\s+`?(\w+)`?\s*\(([\s\S]*?)\)\s*ENGINE/i;
    const tableMatches = sqlContent.matchAll(new RegExp(createTableRegex, 'gi'));

    for (const match of tableMatches) {
      const tableName = match[1];
      const tableBody = match[2];
      
      tables[tableName] = {
        name: tableName,
        columns: this._parseColumns(tableBody),
        primaryKeys: this._parsePrimaryKeys(tableBody),
        foreignKeys: this._parseForeignKeys(tableBody),
        indexes: this._parseIndexes(tableBody)
      };
    }

    // Build relationships from foreign keys
    for (const tableName in tables) {
      const table = tables[tableName];
      for (const fk of table.foreignKeys) {
        relationships.push({
          fromTable: tableName,
          fromColumn: fk.column,
          toTable: fk.referencesTable,
          toColumn: fk.referencesColumn
        });
      }
    }

    // Extract lookup table information
    const lookupTableInfo = this._parseLookupTableInfo(tables);

    schemaCache = {
      tables,
      relationships,
      lookupTableInfo,
      profileTables: this._identifyProfileTables(tables)
    };

    return schemaCache;
  }

  /**
   * Parse columns from table body
   */
  _parseColumns(tableBody) {
    const columns = {};
    const columnRegex = /`(\w+)`\s+([^,]+?)(?:,|$)/g;
    let match;

    while ((match = columnRegex.exec(tableBody)) !== null) {
      const columnName = match[1];
      const columnDef = match[2].trim();
      
      columns[columnName] = {
        name: columnName,
        type: this._extractDataType(columnDef),
        nullable: !columnDef.includes('NOT NULL'),
        default: this._extractDefault(columnDef),
        comment: this._extractComment(columnDef)
      };
    }

    return columns;
  }

  /**
   * Extract data type from column definition
   */
  _extractDataType(columnDef) {
    const typeMatch = columnDef.match(/^(\w+(?:\([^)]+\))?)/);
    return typeMatch ? typeMatch[1] : 'unknown';
  }

  /**
   * Extract default value from column definition
   */
  _extractDefault(columnDef) {
    const defaultMatch = columnDef.match(/DEFAULT\s+([^,\s]+)/i);
    return defaultMatch ? defaultMatch[1] : null;
  }

  /**
   * Extract comment from column definition
   */
  _extractComment(columnDef) {
    const commentMatch = columnDef.match(/COMMENT\s+['"]([^'"]+)['"]/i);
    return commentMatch ? commentMatch[1] : null;
  }

  /**
   * Parse primary keys from table body
   */
  _parsePrimaryKeys(tableBody) {
    const primaryKeyMatch = tableBody.match(/PRIMARY KEY\s*\([^)]*`(\w+)`/i);
    if (primaryKeyMatch) {
      return [primaryKeyMatch[1]];
    }
    
    // Handle composite primary keys
    const compositeMatch = tableBody.match(/PRIMARY KEY\s*\(([^)]+)\)/i);
    if (compositeMatch) {
      const keys = compositeMatch[1].match(/`(\w+)`/g);
      return keys ? keys.map(k => k.replace(/`/g, '')) : [];
    }
    
    return [];
  }

  /**
   * Parse foreign keys from table body
   */
  _parseForeignKeys(tableBody) {
    const foreignKeys = [];
    const fkRegex = /FOREIGN KEY\s*\([^)]*`(\w+)`[^)]*\)\s*REFERENCES\s*`?(\w+)`?\s*\([^)]*`(\w+)`/gi;
    let match;

    while ((match = fkRegex.exec(tableBody)) !== null) {
      foreignKeys.push({
        column: match[1],
        referencesTable: match[2],
        referencesColumn: match[3]
      });
    }

    return foreignKeys;
  }

  /**
   * Parse indexes from table body
   */
  _parseIndexes(tableBody) {
    const indexes = [];
    const indexRegex = /(?:KEY|INDEX)\s+`?(\w+)`?\s*\([^)]*`(\w+)`/gi;
    let match;

    while ((match = indexRegex.exec(tableBody)) !== null) {
      indexes.push({
        name: match[1],
        column: match[2]
      });
    }

    return indexes;
  }

  /**
   * Parse lookup table information
   */
  _parseLookupTableInfo(tables) {
    if (!tables.lookup_table) {
      return {};
    }

    // This will be populated from actual database data if needed
    // For now, return structure info
    return {
      tableName: 'lookup_table',
      categories: ['Gender', 'Education', 'MaritalStatus', 'Religion', 'Caste', 'Profession', 'ReferenceType'],
      structure: tables.lookup_table
    };
  }

  /**
   * Identify profile-related tables
   */
  _identifyProfileTables(tables) {
    const profileTables = [];
    const profileTablePrefix = 'profile_';
    
    for (const tableName in tables) {
      if (tableName.startsWith(profileTablePrefix) || tableName === 'profile_personal') {
        profileTables.push(tableName);
      }
    }

    // Also include account table as it's related
    if (tables.account) {
      profileTables.push('account');
    }

    return profileTables;
  }

  /**
   * Get schema metadata formatted for AI prompts
   */
  getSchemaForPrompt() {
    const schema = this.parse();
    let prompt = '## Database Schema\n\n';
    
    // Add main profile table info
    if (schema.tables.profile_personal) {
      prompt += '### Main Profile Table: profile_personal\n';
      prompt += this._formatTableForPrompt(schema.tables.profile_personal);
      prompt += '\n';
    }

    // Add related profile tables
    prompt += '### Related Profile Tables:\n';
    for (const tableName of schema.profileTables) {
      if (tableName !== 'profile_personal' && schema.tables[tableName]) {
        prompt += `\n#### ${tableName}\n`;
        prompt += this._formatTableForPrompt(schema.tables[tableName]);
        prompt += '\n';
      }
    }

    // Add relationships
    prompt += '\n### Table Relationships:\n';
    for (const rel of schema.relationships) {
      if (schema.profileTables.includes(rel.fromTable) || schema.profileTables.includes(rel.toTable)) {
        prompt += `- ${rel.fromTable}.${rel.fromColumn} -> ${rel.toTable}.${rel.toColumn}\n`;
      }
    }

    // Add lookup table info
    if (schema.lookupTableInfo.tableName) {
      prompt += '\n### Lookup Table Information:\n';
      prompt += 'The `lookup_table` contains reference data for categories like Gender, Education, etc.\n';
      prompt += 'Key categories: ' + schema.lookupTableInfo.categories.join(', ') + '\n';
      prompt += 'When querying, you may need to join with lookup_table to get human-readable values.\n';
    }

    return prompt;
  }

  /**
   * Format table information for AI prompt
   */
  _formatTableForPrompt(table) {
    let formatted = `Columns:\n`;
    for (const colName in table.columns) {
      const col = table.columns[colName];
      formatted += `  - ${colName} (${col.type})`;
      if (col.comment) {
        formatted += ` - ${col.comment}`;
      }
      if (!col.nullable) {
        formatted += ' [NOT NULL]';
      }
      formatted += '\n';
    }
    
    if (table.primaryKeys.length > 0) {
      formatted += `Primary Key: ${table.primaryKeys.join(', ')}\n`;
    }
    
    if (table.foreignKeys.length > 0) {
      formatted += 'Foreign Keys:\n';
      for (const fk of table.foreignKeys) {
        formatted += `  - ${fk.column} -> ${fk.referencesTable}.${fk.referencesColumn}\n`;
      }
    }
    
    return formatted;
  }

  /**
   * Clear schema cache (useful for testing or reloading)
   */
  clearCache() {
    schemaCache = null;
  }
}

export default SchemaParser;

