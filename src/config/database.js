import mysql from "mysql2/promise";
import { env } from "./env.js";

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

/**
 * Execute a parameterized SQL query.
 *
 * @param {string} sql - SQL query with ? placeholders
 * @param {any[]} [params] - Query parameters
 * @returns {Promise<any>} Query results
 */
export const query = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows;
};

/**
 * Checks MySQL database connectivity.
 *
 * @returns {Promise<{ isConnected: boolean, error?: string }>}
 */
export const checkDatabaseConnection = async () => {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    return { isConnected: true };
  } catch (error) {
    return { isConnected: false, error: error.message };
  }
};
