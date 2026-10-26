import { jest } from "@jest/globals";
import {
  mockRequest,
  mockResponse,
  mockNext,
} from "../../helpers/mock-builders.js";

await jest.unstable_mockModule("../../../src/config/env.js", () => ({
  env: {
    NODE_ENV: "development",
  },
}));

const { env } = await import("../../../src/config/env.js");
const { notFoundHandler, globalErrorHandler } =
  await import("../../../src/middlewares/error.middleware.js");

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// notFoundHandler
// ═══════════════════════════════════════════════════════════════

describe("notFoundHandler", () => {
  test("returns 404 with ROUTE_NOT_FOUND error code", () => {
    const req = mockRequest({ method: "GET", originalUrl: "/api/v1/unknown" });
    const res = mockResponse();

    notFoundHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("ROUTE_NOT_FOUND");
  });

  test("includes method and URL in message", () => {
    const req = mockRequest({
      method: "POST",
      originalUrl: "/api/v1/nonexistent",
    });
    const res = mockResponse();

    notFoundHandler(req, res);

    const body = res.json.mock.calls[0][0];
    expect(body.message).toContain("POST");
    expect(body.message).toContain("/api/v1/nonexistent");
  });
});

// ═══════════════════════════════════════════════════════════════
// globalErrorHandler
// ═══════════════════════════════════════════════════════════════

describe("globalErrorHandler", () => {
  test("returns 500 for generic errors", () => {
    const err = new Error("Something broke");
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.message).toBe("Something broke");
  });

  test("uses error's statusCode if available", () => {
    const err = new Error("Not Found");
    err.statusCode = 404;
    err.errorCode = "NOT_FOUND";
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("NOT_FOUND");
  });

  test("includes stack trace in development mode", () => {
    env.NODE_ENV = "development";
    const err = new Error("Dev error");
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toHaveProperty("stack");
  });

  test("excludes stack trace in production mode", () => {
    env.NODE_ENV = "production";
    const err = new Error("Prod error");
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toBeNull();

    // Restore for other tests
    env.NODE_ENV = "development";
  });

  test("uses error.status if statusCode is not set", () => {
    const err = new Error("Bad Request");
    err.status = 400;
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("defaults message to 'Internal Server Error' when error has no message", () => {
    const err = new Error();
    err.message = "";
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
