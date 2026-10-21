import { authService, AuthError } from "../services/auth.service.js";
import { successResponse, errorResponse } from "../utils/response.util.js";

class AuthController {
  constructor(service = authService) {
    this.authService = service;
  }

  register = async (req, res, next) => {
    try {
      const { username, mobile, email, firstName, lastName, password } =
        req.body;
      const result = await this.authService.register({
        username,
        mobile,
        email,
        firstName,
        lastName,
        password,
      });

      return successResponse(res, {
        statusCode: 201,
        message: "User registered successfully",
        data: result,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  login = async (req, res, next) => {
    try {
      const { identifier, password } = req.body;
      const result = await this.authService.login({ identifier, password });

      return successResponse(res, {
        statusCode: 200,
        message: "Logged in successfully",
        data: result,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  resetPassword = async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      await this.authService.resetPassword(req.user.id, {
        currentPassword,
        newPassword,
      });

      return successResponse(res, {
        statusCode: 200,
        message: "Password reset successfully",
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  forgotPassword = async (req, res, next) => {
    try {
      const { identifier, newPassword } = req.body;
      await this.authService.forgotPassword({ identifier, newPassword });

      return successResponse(res, {
        statusCode: 200,
        message: "Password updated successfully",
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  getMe = async (req, res, next) => {
    try {
      const profile = await this.authService.getProfile(req.user.id);

      return successResponse(res, {
        statusCode: 200,
        message: "Profile retrieved successfully",
        data: profile,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  #handleError(res, error, next) {
    if (error instanceof AuthError) {
      return errorResponse(res, {
        statusCode: error.statusCode,
        message: error.message,
        errorCode: error.errorCode,
      });
    }
    next(error);
  }
}

export const authController = new AuthController();
