import { errorResponse } from "../utils/response.util.js";
import { env } from "../config/env.js";

export const notFoundHandler = (req, res) => {
  return errorResponse(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    errorCode: "ROUTE_NOT_FOUND",
  });
};

export const globalErrorHandler = (err, _req, res, _next) => {
  console.error("Unhandled Error:", err);

  const statusCode =
    err.statusCode ||
    (err.status && typeof err.status === "number" ? err.status : 500);
  const message = err.message || "Internal Server Error";
  const errorCode = err.errorCode || err.code || "INTERNAL_SERVER_ERROR";

  const details =
    env.NODE_ENV === "development"
      ? { stack: err.stack, details: err.details || null }
      : err.details || null;

  return errorResponse(res, {
    statusCode,
    message,
    errorCode,
    details,
  });
};
