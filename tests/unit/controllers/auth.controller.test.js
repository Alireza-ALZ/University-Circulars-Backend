import { jest } from "@jest/globals";
import {
  mockRequest,
  mockResponse,
  mockNext,
} from "../../helpers/mock-builders.js";

class MockAuthError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  resetPassword: jest.fn(),
  forgotPassword: jest.fn(),
  getProfile: jest.fn(),
};

await jest.unstable_mockModule("../../../src/services/auth.service.js", () => ({
  AuthError: MockAuthError,
  authService: mockAuthService,
}));

const { authController } =
  await import("../../../src/controllers/auth.controller.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// register
// ═══════════════════════════════════════════════════════════════

describe("AuthController.register", () => {
  test("calls service.register and returns 201 success response", async () => {
    const mockResult = { token: "jwt-token", user: { id: 1 } };
    mockAuthService.register.mockResolvedValue(mockResult);

    const req = mockRequest({
      body: {
        username: "test",
        mobile: "09123456789",
        email: "test@test.ir",
        firstName: "علی",
        lastName: "رضایی",
        password: "password123",
      },
    });
    const res = mockResponse();
    const next = mockNext();

    await authController.register(req, res, next);

    expect(mockAuthService.register).toHaveBeenCalledWith({
      username: "test",
      mobile: "09123456789",
      email: "test@test.ir",
      firstName: "علی",
      lastName: "رضایی",
      password: "password123",
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 201,
        data: mockResult,
      }),
    );
  });

  test("returns error response when AuthError thrown", async () => {
    mockAuthService.register.mockRejectedValue(
      new MockAuthError("Username taken", 409, "USERNAME_TAKEN"),
    );

    const req = mockRequest({ body: { username: "taken" } });
    const res = mockResponse();
    const next = mockNext();

    await authController.register(req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 409,
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next(error) for non-AuthError exceptions", async () => {
    const genericError = new Error("Database connection failed");
    mockAuthService.register.mockRejectedValue(genericError);

    const req = mockRequest({ body: {} });
    const res = mockResponse();
    const next = mockNext();

    await authController.register(req, res, next);

    expect(next).toHaveBeenCalledWith(genericError);
  });
});

// ═══════════════════════════════════════════════════════════════
// login
// ═══════════════════════════════════════════════════════════════

describe("AuthController.login", () => {
  test("calls service.login and returns 200 success response", async () => {
    const mockResult = { token: "jwt-token", user: { id: 1 } };
    mockAuthService.login.mockResolvedValue(mockResult);

    const req = mockRequest({
      body: { identifier: "test_user", password: "password123" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authController.login(req, res, next);

    expect(mockAuthService.login).toHaveBeenCalledWith({
      identifier: "test_user",
      password: "password123",
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 200,
        data: mockResult,
      }),
    );
  });

  test("handles AuthError for invalid credentials", async () => {
    mockAuthService.login.mockRejectedValue(
      new MockAuthError("Invalid credentials", 401, "INVALID_CREDENTIALS"),
    );

    const req = mockRequest({ body: { identifier: "wrong", password: "bad" } });
    const res = mockResponse();
    const next = mockNext();

    await authController.login(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// resetPassword
// ═══════════════════════════════════════════════════════════════

describe("AuthController.resetPassword", () => {
  test("uses req.user.id and body fields, returns 200", async () => {
    mockAuthService.resetPassword.mockResolvedValue({ success: true });

    const req = mockRequest({
      user: { id: 5 },
      body: { currentPassword: "old", newPassword: "newPass123" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authController.resetPassword(req, res, next);

    expect(mockAuthService.resetPassword).toHaveBeenCalledWith(5, {
      currentPassword: "old",
      newPassword: "newPass123",
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 200,
        message: "Password reset successfully",
      }),
    );
  });
});

// ═══════════════════════════════════════════════════════════════
// forgotPassword
// ═══════════════════════════════════════════════════════════════

describe("AuthController.forgotPassword", () => {
  test("calls service and returns 200", async () => {
    mockAuthService.forgotPassword.mockResolvedValue({ success: true });

    const req = mockRequest({
      body: { identifier: "test_user", newPassword: "newPass123" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authController.forgotPassword(req, res, next);

    expect(mockAuthService.forgotPassword).toHaveBeenCalledWith({
      identifier: "test_user",
      newPassword: "newPass123",
    });
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

// ═══════════════════════════════════════════════════════════════
// getMe
// ═══════════════════════════════════════════════════════════════

describe("AuthController.getMe", () => {
  test("uses req.user.id and returns profile in data", async () => {
    const profile = { id: 3, username: "user3", role: "USER" };
    mockAuthService.getProfile.mockResolvedValue(profile);

    const req = mockRequest({ user: { id: 3 } });
    const res = mockResponse();
    const next = mockNext();

    await authController.getMe(req, res, next);

    expect(mockAuthService.getProfile).toHaveBeenCalledWith(3);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: profile,
      }),
    );
  });

  test("handles user not found AuthError", async () => {
    mockAuthService.getProfile.mockRejectedValue(
      new MockAuthError("User not found", 404, "USER_NOT_FOUND"),
    );

    const req = mockRequest({ user: { id: 999 } });
    const res = mockResponse();
    const next = mockNext();

    await authController.getMe(req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });
});
