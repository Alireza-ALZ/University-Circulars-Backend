import {
  successResponse,
  errorResponse,
} from "../../../src/utils/response.util.js";
import { mockResponse } from "../../helpers/mock-builders.js";

describe("successResponse", () => {
  test("sends correct JSON structure with default values", () => {
    const res = mockResponse();
    successResponse(res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      statusCode: 200,
      message: "Operation completed successfully",
      data: null,
      error: null,
    });
  });

  test("sends custom statusCode", () => {
    const res = mockResponse();
    successResponse(res, { statusCode: 201, message: "Created" });

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 201,
        message: "Created",
      }),
    );
  });

  test("includes data payload when provided", () => {
    const res = mockResponse();
    const data = { id: 1, username: "test" };
    successResponse(res, { data });

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data }));
  });

  test("always sets error to null", () => {
    const res = mockResponse();
    successResponse(res, { data: { test: true } });

    const body = res.json.mock.calls[0][0];
    expect(body.error).toBeNull();
  });

  test("always sets success to true", () => {
    const res = mockResponse();
    successResponse(res, { statusCode: 201 });

    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(true);
  });
});

describe("errorResponse", () => {
  test("sends correct JSON structure with defaults", () => {
    const res = mockResponse();
    errorResponse(res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      statusCode: 500,
      message: "An error occurred",
      data: null,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        details: null,
      },
    });
  });

  test("sends custom statusCode and error code", () => {
    const res = mockResponse();
    errorResponse(res, {
      statusCode: 401,
      message: "Unauthorized",
      errorCode: "UNAUTHORIZED",
    });

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        message: "Unauthorized",
        error: { code: "UNAUTHORIZED", details: null },
      }),
    );
  });

  test("includes error details when provided", () => {
    const res = mockResponse();
    const details = [{ field: "email", message: "Invalid" }];
    errorResponse(res, {
      statusCode: 400,
      errorCode: "VALIDATION_ERROR",
      details,
    });

    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toEqual(details);
  });

  test("always sets success to false", () => {
    const res = mockResponse();
    errorResponse(res, { statusCode: 404 });

    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
  });

  test("defaults data to null", () => {
    const res = mockResponse();
    errorResponse(res, { statusCode: 400 });

    const body = res.json.mock.calls[0][0];
    expect(body.data).toBeNull();
  });
});
