/**
 * Send a standardized success response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {Object} options
 * @param {number} [options.statusCode=200] - HTTP status code
 * @param {string} [options.message='Operation completed successfully'] - Human-readable summary
 * @param {any} [options.data=null] - Payload data
 * @returns {import('express').Response}
 */
export const successResponse = (
  res,
  {
    statusCode = 200,
    message = "Operation completed successfully",
    data = null,
  } = {},
) => {
  return res.status(statusCode).json({
    success: true,
    statusCode,
    message,
    data,
    error: null,
  });
};

/**
 * Send a standardized error response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {Object} options
 * @param {number} [options.statusCode=500] - HTTP status code
 * @param {string} [options.message='An error occurred'] - Human-readable summary
 * @param {string} [options.errorCode='INTERNAL_SERVER_ERROR'] - Machine-readable error code
 * @param {any} [options.details=null] - Detailed error info or validation field errors
 * @param {any} [options.data=null] - Optional data payload
 * @returns {import('express').Response}
 */
export const errorResponse = (
  res,
  {
    statusCode = 500,
    message = "An error occurred",
    errorCode = "INTERNAL_SERVER_ERROR",
    details = null,
    data = null,
  } = {},
) => {
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    data,
    error: {
      code: errorCode,
      details,
    },
  });
};
