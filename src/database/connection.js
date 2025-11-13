import mysql from 'mysql2/promise';
import config from '../../config/config.js';

let pool = null;

/**
 * Get or create MySQL connection pool
 * @returns {Promise<mysql.Pool>} MySQL connection pool
 * @throws {Error} If database connection is disabled
 */
export async function getPool() {
  if (!config.database.enableConnection) {
    throw new Error('Database connection is disabled. Set DB_ENABLE_CONNECTION=true to enable database operations.');
  }
  
  if (!pool) {
    pool = mysql.createPool({
      host: config.database.host,
      user: config.database.user,
      password: config.database.password,
      database: config.database.database,
      port: config.database.port,
      waitForConnections: config.database.waitForConnections,
      connectionLimit: config.database.connectionLimit,
      queueLimit: config.database.queueLimit,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });
  }
  return pool;
}

/**
 * Execute a SQL query
 * @param {string} sql - SQL query string
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} Query results
 */
export async function executeQuery(sql, params = []) {
  const connectionPool = await getPool();
  try {
    const [rows] = await connectionPool.execute(sql, params);
    return rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw new Error(`Database query failed: ${error.message}`);
  }
}

/**
 * Execute a SQL query and return first result
 * @param {string} sql - SQL query string
 * @param {Array} params - Query parameters
 * @returns {Promise<Object|null>} First row or null
 */
export async function executeQueryOne(sql, params = []) {
  const results = await executeQuery(sql, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * Close the connection pool
 * @returns {Promise<void>}
 */
export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/**
 * Test database connection
 * @returns {Promise<boolean>} True if connection successful, false if disabled or failed
 */
export async function testConnection() {
  if (!config.database.enableConnection) {
    console.log('[INFO] Database connection is disabled. Set DB_ENABLE_CONNECTION=true to enable.');
    return false;
  }
  
  try {
    const connectionPool = await getPool();
    await connectionPool.execute('SELECT 1');
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

export default {
  getPool,
  executeQuery,
  executeQueryOne,
  closePool,
  testConnection
};

