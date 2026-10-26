import { jest } from "@jest/globals";

/**
 * Build a mock Express request object.
 *
 * @param {Object} overrides - Fields to set on the request
 * @returns {Object} Mock req
 */
export const mockRequest = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  headers: {},
  method: "GET",
  originalUrl: "/test",
  user: undefined,
  ...overrides,
});

/**
 * Build a mock Express response object with spies.
 *
 * @returns {Object} Mock res with jest-tracked .status().json()
 */
export const mockResponse = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

/**
 * Build a mock next function.
 *
 * @returns {jest.Mock} Mock next
 */
export const mockNext = () => jest.fn();
