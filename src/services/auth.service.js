import { userRepository } from "../repositories/user.repository.js";
import { hashPassword, comparePassword } from "../utils/hash.util.js";
import { generateToken } from "../utils/token.util.js";
import { env } from "../config/env.js";

/**
 * Custom operational error class with HTTP status code and machine error code
 */
export class AuthError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

class AuthService {
  async register({ username, mobile, email, firstName, lastName, password }) {
    const existingUsername = await userRepository.findByUsername(username);
    if (existingUsername) {
      throw new AuthError("Username is already taken", 409, "USERNAME_TAKEN");
    }

    const existingMobile = await userRepository.findByMobile(mobile);
    if (existingMobile) {
      throw new AuthError(
        "Mobile number is already registered",
        409,
        "MOBILE_TAKEN",
      );
    }

    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) {
      throw new AuthError(
        "Email address is already registered",
        409,
        "EMAIL_TAKEN",
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await userRepository.create({
      username,
      mobile,
      email,
      firstName,
      lastName,
      passwordHash,
      role: "USER",
    });

    const token = generateToken({
      id: user.id,
      username: user.username,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
    });

    return { token, user };
  }

  async login({ identifier, password }) {
    const user = await userRepository.findByIdentifier(identifier);
    if (!user) {
      throw new AuthError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    if (!user.isActive) {
      throw new AuthError(
        "User account has been deactivated",
        403,
        "ACCOUNT_DEACTIVATED",
      );
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      throw new AuthError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const token = generateToken({
      id: user.id,
      username: user.username,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
    });

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        mobile: user.mobile,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isActive: user.isActive,
      },
    };
  }

  async resetPassword(userId, { currentPassword, newPassword }) {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new AuthError("User account not found", 404, "USER_NOT_FOUND");
    }

    const isMatch = await comparePassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new AuthError(
        "Current password is incorrect",
        400,
        "INCORRECT_PASSWORD",
      );
    }

    const newPasswordHash = await hashPassword(newPassword);
    await userRepository.updatePassword(userId, newPasswordHash);

    return { success: true };
  }

  async forgotPassword({ identifier, newPassword }) {
    const user = await userRepository.findByIdentifier(identifier);
    if (!user) {
      throw new AuthError(
        "No user found with the provided username or mobile number",
        404,
        "USER_NOT_FOUND",
      );
    }

    const newPasswordHash = await hashPassword(newPassword);
    await userRepository.updatePassword(user.id, newPasswordHash);

    return { success: true };
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    }
    return user;
  }

  async seedInitialSuperAdmin() {
    const superAdmin = await userRepository.findSuperAdmin();
    if (!superAdmin) {
      const username = env.SUPER_ADMIN_INITIAL_USERNAME;
      const mobile = env.SUPER_ADMIN_INITIAL_MOBILE;
      const email =
        env.SUPER_ADMIN_INITIAL_EMAIL || "superadmin@university.ac.ir";
      const password = env.SUPER_ADMIN_INITIAL_PASSWORD;

      const existing = await userRepository.findByIdentifier(username);
      if (!existing) {
        const passwordHash = await hashPassword(password);
        await userRepository.create({
          username,
          mobile,
          email,
          firstName: "مدیر",
          lastName: "سیستم",
          passwordHash,
          role: "SUPER_ADMIN",
        });
        console.log(`Initial SUPER_ADMIN account created: ${username}`);
      }
    }
  }
}

export const authService = new AuthService();
