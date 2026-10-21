import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

/**
 * Generate a signed JWT token.
 *
 * @param {Object} payload - User data to encode { id, username, mobile, role }
 * @param {string} [expiresIn] - Optional custom expiration duration
 * @returns {string} Signed JWT string
 */
export const generateToken = (payload, expiresIn = env.JWT_EXPIRES_IN) => {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
};

/**
 * Verify and decode a JWT token.
 *
 * @param {string} token - JWT string to verify
 * @returns {Object} Decoded payload
 * @throws {jwt.JsonWebTokenError} If token is invalid or expired
 */
export const verifyToken = (token) => {
  return jwt.verify(token, env.JWT_SECRET);
};
