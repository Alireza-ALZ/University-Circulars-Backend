import { errorResponse } from "../utils/response.util.js";

/**
 * Shared middleware factory for validating a specific request part using Joi.
 *
 * @param {'body'|'params'|'query'} part - Request property to validate
 * @param {import('joi').ObjectSchema} schema - Joi schema to validate against
 * @returns {import('express').RequestHandler}
 */
const validateRequestPart = (part, schema) => (req, res, next) => {
  const { error, value } = schema.validate(req[part] || {}, {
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

  req[part] = value;
  next();
};

/**
 * Middleware factory for request body validation using Joi.
 *
 * @param {import('joi').ObjectSchema} schema - Joi schema to validate req.body against
 * @returns {import('express').RequestHandler}
 */
export const validateBody = (schema) => validateRequestPart("body", schema);

/**
 * Middleware factory for route parameter validation using Joi.
 *
 * @param {import('joi').ObjectSchema} schema - Joi schema to validate req.params against
 * @returns {import('express').RequestHandler}
 */
export const validateParams = (schema) => validateRequestPart("params", schema);
