import { verifyToken } from "../utils/token.util.js";
import { userRepository } from "../repositories/user.repository.js";
import { errorResponse } from "../utils/response.util.js";

/**
 * Middleware to authenticate requests using JWT Bearer token.
 */
export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return errorResponse(res, {
      statusCode: 401,
      message: "Authorization token is required",
      errorCode: "UNAUTHORIZED",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyToken(token);

    const user = await userRepository.findById(decoded.id);

    if (!user) {
      return errorResponse(res, {
        statusCode: 401,
        message: "User account no longer exists",
        errorCode: "UNAUTHORIZED",
      });
    }

    if (!user.isActive) {
      return errorResponse(res, {
        statusCode: 403,
        message: "User account has been deactivated",
        errorCode: "ACCOUNT_DEACTIVATED",
      });
    }

    // Attach authenticated user to request
    req.user = {
      id: user.id,
      username: user.username,
      mobile: user.mobile,
      role: user.role,
      subgroups: user.subgroups || [],
      permissions: user.permissions ?? null,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    return errorResponse(res, {
      statusCode: 401,
      message: "Invalid or expired authorization token",
      errorCode: "INVALID_OR_EXPIRED_TOKEN",
    });
  }
};

/**
 * Middleware factory for Role-Based Access Control (RBAC).
 *
 * @param {string[]} allowedRoles - List of allowed roles (e.g. ['ADMIN', 'SUPER_ADMIN'])
 * @returns {import('express').RequestHandler}
 */
export const requireRole =
  (allowedRoles = []) =>
  (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, {
        statusCode: 401,
        message: "Authentication required",
        errorCode: "UNAUTHORIZED",
      });
    }

    if (req.user.role === null || req.user.role === undefined) {
      return errorResponse(res, {
        statusCode: 403,
        message: "Your account role is pending admin assignment",
        errorCode: "ROLE_PENDING_ASSIGNMENT",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(res, {
        statusCode: 403,
        message: "You do not have permission to access this resource",
        errorCode: "FORBIDDEN",
      });
    }

    next();
  };
