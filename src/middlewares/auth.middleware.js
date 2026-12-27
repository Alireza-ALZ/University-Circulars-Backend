import { verifyToken } from "../utils/token.util.js";
import { userRepository } from "../repositories/user.repository.js";
import { errorResponse } from "../utils/response.util.js";

/**
 * Resolve and validate an authenticated user from the Authorization Bearer header.
 *
 * @param {import('express').Request} req
 * @returns {Promise<{ user?: Object, error?: Object }>}
 */
const resolveUserFromBearerHeader = async (req) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      error: {
        statusCode: 401,
        message: "Authorization token is required",
        errorCode: "UNAUTHORIZED",
      },
    };
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = verifyToken(token);

    const user = await userRepository.findById(decoded.id);

    if (!user) {
      return {
        error: {
          statusCode: 401,
          message: "User account no longer exists",
          errorCode: "UNAUTHORIZED",
        },
      };
    }

    if (!user.isActive) {
      return {
        error: {
          statusCode: 403,
          message: "User account has been deactivated",
          errorCode: "ACCOUNT_DEACTIVATED",
        },
      };
    }

    return {
      user: {
        id: user.id,
        username: user.username,
        mobile: user.mobile,
        role: user.role,
        subgroups: user.subgroups || [],
        permissions: user.permissions ?? null,
        isActive: user.isActive,
      },
    };
  } catch (error) {
    return {
      error: {
        statusCode: 401,
        message: "Invalid or expired authorization token",
        errorCode: "INVALID_OR_EXPIRED_TOKEN",
      },
    };
  }
};

/**
 * Middleware to authenticate requests using JWT Bearer token.
 */
export const authenticateToken = async (req, res, next) => {
  const { user, error } = await resolveUserFromBearerHeader(req);

  if (error) {
    return errorResponse(res, error);
  }

  req.user = user;
  next();
};

/**
 * Optional authentication middleware.
 * Proceeds with `req.user = null` when no Authorization header is provided.
 * If an Authorization header is present, validates it strictly like `authenticateToken`.
 */
export const optionalAuth = async (req, res, next) => {
  if (!req.headers.authorization) {
    req.user = null;
    return next();
  }

  const { user, error } = await resolveUserFromBearerHeader(req);

  if (error) {
    return errorResponse(res, error);
  }

  req.user = user;
  next();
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

/**
 * Middleware factory for granular ADMIN permission enforcement (fail-closed).
 * SUPER_ADMIN passes unconditionally; ADMIN requires `permissions[permission] === true`.
 *
 * @param {string} permission - Permission key from `PERMISSIONS`
 * @returns {import('express').RequestHandler}
 */
export const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) {
    return errorResponse(res, {
      statusCode: 401,
      message: "Authentication required",
      errorCode: "UNAUTHORIZED",
    });
  }

  if (req.user.role === "SUPER_ADMIN") {
    return next();
  }

  if (req.user.role === "ADMIN") {
    const hasPermission =
      req.user.permissions &&
      typeof req.user.permissions === "object" &&
      req.user.permissions[permission] === true;

    if (!hasPermission) {
      return errorResponse(res, {
        statusCode: 403,
        message:
          "You do not have the required permission to perform this action",
        errorCode: "INSUFFICIENT_PERMISSION",
      });
    }

    return next();
  }

  return errorResponse(res, {
    statusCode: 403,
    message: "You do not have permission to access this resource",
    errorCode: "FORBIDDEN",
  });
};
