import Joi from "joi";
import {
  validateBody,
  validateParams,
} from "../../../src/middlewares/validate.middleware.js";
import {
  mockRequest,
  mockResponse,
  mockNext,
} from "../../helpers/mock-builders.js";

const testSchema = Joi.object({
  name: Joi.string().min(2).required(),
  age: Joi.number().min(0).required(),
  email: Joi.string().email().lowercase().required(),
});

describe("validateBody", () => {
  test("passes valid body and calls next() with parsed data", () => {
    const req = mockRequest({
      body: { name: "Ali", age: 25, email: "Test@Mail.com" },
    });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.body.email).toBe("test@mail.com");
  });

  test("returns 400 VALIDATION_ERROR with field details for invalid body", () => {
    const req = mockRequest({
      body: { name: "A", age: -1, email: "not-email" },
    });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toBeInstanceOf(Array);
    expect(body.error.details.length).toBeGreaterThan(0);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns multiple field errors when multiple fields invalid", () => {
    const req = mockRequest({
      body: { name: "A", email: "bad" },
    });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    const body = res.json.mock.calls[0][0];
    expect(body.error.details.length).toBeGreaterThanOrEqual(2);
  });

  test("each field error has field and message properties", () => {
    const req = mockRequest({
      body: { name: "A", age: 25, email: "bad" },
    });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    const body = res.json.mock.calls[0][0];
    for (const detail of body.error.details) {
      expect(detail).toHaveProperty("field");
      expect(detail).toHaveProperty("message");
    }
  });

  test("handles completely empty body", () => {
    const req = mockRequest({ body: {} });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  test("handles undefined body", () => {
    const req = mockRequest({ body: undefined });
    const res = mockResponse();
    const next = mockNext();

    validateBody(testSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});

describe("validateParams", () => {
  const paramSchema = Joi.object({
    id: Joi.number().integer().positive().required(),
  });

  test("passes valid params, coerces types, and calls next()", () => {
    const req = mockRequest({ params: { id: "42" } });
    const res = mockResponse();
    const next = mockNext();

    validateParams(paramSchema)(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.params.id).toBe(42);
  });

  test("returns 400 VALIDATION_ERROR for non-numeric id", () => {
    const req = mockRequest({ params: { id: "abc" } });
    const res = mockResponse();
    const next = mockNext();

    validateParams(paramSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details[0]).toHaveProperty("field", "id");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 400 VALIDATION_ERROR for negative or zero id", () => {
    const req = mockRequest({ params: { id: "0" } });
    const res = mockResponse();
    const next = mockNext();

    validateParams(paramSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 400 VALIDATION_ERROR when params is empty", () => {
    const req = mockRequest({ params: {} });
    const res = mockResponse();
    const next = mockNext();

    validateParams(paramSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
