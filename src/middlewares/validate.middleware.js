import { errorResponse } from "../utils/response.util.js";

/**
 * Middleware factory for request validation using Joi.
 *
 * @param {import('joi').ObjectSchema} schema - Joi schema to validate req.body against
 * @returns {import('express').RequestHandler}
 */
export const validateBody = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body || {}, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((err) => ({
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

  req.body = value;
  next();
};
