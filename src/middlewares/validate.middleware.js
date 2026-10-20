import { errorResponse } from "../utils/response.util.js";

/**
 * Middleware factory for request validation using Zod.
 *
 * @param {import('zod').ZodSchema} schema - Zod schema to validate req.body against
 * @returns {import('express').RequestHandler}
 */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.errors.map((err) => ({
      field: err.path.join("."),
      message: err.message,
    }));

    return errorResponse(res, {
      statusCode: 400,
      message: "Validation error",
      errorCode: "VALIDATION_ERROR",
      details,
    });
  }

  req.body = result.data;
  next();
};
