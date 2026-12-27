import { jest } from "@jest/globals";
import {
  mockDbUser,
  mockCreatedUser,
  mockDeactivatedUser,
} from "../../helpers/fixtures.js";

const mockUserRepository = {
  findByUsername: jest.fn(),
  findByMobile: jest.fn(),
  findByEmail: jest.fn(),
  findByIdentifier: jest.fn(),
  findById: jest.fn(),
  findByIdWithPassword: jest.fn(),
  findSuperAdmin: jest.fn(),
  create: jest.fn(),
  updatePassword: jest.fn(),
};

await jest.unstable_mockModule(
  "../../../src/repositories/user.repository.js",
  () => ({
    userRepository: mockUserRepository,
  }),
);

const mockHashPassword = jest.fn().mockResolvedValue("$2b$10$hashedpassword");
const mockComparePassword = jest.fn();
await jest.unstable_mockModule("../../../src/utils/hash.util.js", () => ({
  hashPassword: mockHashPassword,
  comparePassword: mockComparePassword,
}));

const mockGenerateToken = jest.fn().mockReturnValue("mock-jwt-token");
await jest.unstable_mockModule("../../../src/utils/token.util.js", () => ({
  generateToken: mockGenerateToken,
}));

const mockEnv = {
  NODE_ENV: "test",
  SUPER_ADMIN_INITIAL_USERNAME: "seed_admin",
  SUPER_ADMIN_INITIAL_MOBILE: "09120000000",
  SUPER_ADMIN_INITIAL_EMAIL: "seed_admin@university.ac.ir",
  SUPER_ADMIN_INITIAL_PASSWORD: "SeedAdmin@123",
};
await jest.unstable_mockModule("../../../src/config/env.js", () => ({
  env: mockEnv,
}));

const { authService: service, AuthError } =
  await import("../../../src/services/auth.service.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// register
// ═══════════════════════════════════════════════════════════════

describe("AuthService.register", () => {
  const registerData = {
    username: "test_user",
    mobile: "09123456789",
    email: "test@university.ac.ir",
    firstName: "علیرضا",
    lastName: "علیزاده",
    password: "password123",
  };

  test("registers successfully and returns token + user", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue(mockCreatedUser);

    const result = await service.register(registerData);

    expect(result).toHaveProperty("token", "mock-jwt-token");
    expect(result).toHaveProperty("user");
    expect(result.user.id).toBe(1);
    expect(result.user.role).toBeNull();
    expect(result.user.subgroups).toEqual([]);
  });

  test("throws AuthError(409, USERNAME_TAKEN) when username exists", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(mockDbUser);

    await expect(service.register(registerData)).rejects.toThrow(AuthError);
    await expect(service.register(registerData)).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "USERNAME_TAKEN",
    });
  });

  test("throws AuthError(409, MOBILE_TAKEN) when mobile exists", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(mockDbUser);

    await expect(service.register(registerData)).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "MOBILE_TAKEN",
    });
  });

  test("throws AuthError(409, EMAIL_TAKEN) when email exists", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(mockDbUser);

    await expect(service.register(registerData)).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "EMAIL_TAKEN",
    });
  });

  test("calls hashPassword with the raw password", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue(mockCreatedUser);

    await service.register(registerData);

    expect(mockHashPassword).toHaveBeenCalledWith("password123");
  });

  test("calls userRepository.create with hashed password and role=null", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue(mockCreatedUser);

    await service.register(registerData);

    expect(mockUserRepository.create).toHaveBeenCalledWith({
      username: "test_user",
      mobile: "09123456789",
      email: "test@university.ac.ir",
      firstName: "علیرضا",
      lastName: "علیزاده",
      passwordHash: "$2b$10$hashedpassword",
      role: null,
    });
  });

  test("propagates raw Prisma P2002 error on concurrent-registration race (not an AuthError)", async () => {
    // Two concurrent registers both pass the findXxx checks; the loser of the
    // insert hits the DB unique constraint. Current behavior: the raw Prisma
    // error escapes AuthService, so the controller forwards it as a 500.
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(null);

    const p2002Error = new Error(
      "Unique constraint failed on the fields: (`username`)",
    );
    p2002Error.code = "P2002";
    mockUserRepository.create.mockRejectedValue(p2002Error);

    await expect(service.register(registerData)).rejects.toBe(p2002Error);
    await expect(service.register(registerData)).rejects.not.toThrow(AuthError);
  });

  test("calls generateToken with correct user payload", async () => {
    mockUserRepository.findByUsername.mockResolvedValue(null);
    mockUserRepository.findByMobile.mockResolvedValue(null);
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue(mockCreatedUser);

    await service.register(registerData);

    expect(mockGenerateToken).toHaveBeenCalledWith({
      id: mockCreatedUser.id,
      username: mockCreatedUser.username,
      mobile: mockCreatedUser.mobile,
      email: mockCreatedUser.email,
      role: mockCreatedUser.role,
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// login
// ═══════════════════════════════════════════════════════════════

describe("AuthService.login", () => {
  const loginData = { identifier: "test_user", password: "password123" };

  test("logs in successfully with valid credentials", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(true);

    const result = await service.login(loginData);

    expect(result).toHaveProperty("token", "mock-jwt-token");
    expect(result).toHaveProperty("user");
    expect(result.user.username).toBe("test_user");
  });

  test("throws AuthError(401, INVALID_CREDENTIALS) when user not found", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(null);

    await expect(service.login(loginData)).rejects.toMatchObject({
      statusCode: 401,
      errorCode: "INVALID_CREDENTIALS",
    });
  });

  test("throws AuthError(403, ACCOUNT_DEACTIVATED) when user is inactive", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDeactivatedUser);

    await expect(service.login(loginData)).rejects.toMatchObject({
      statusCode: 403,
      errorCode: "ACCOUNT_DEACTIVATED",
    });
  });

  test("throws AuthError(401, INVALID_CREDENTIALS) when password doesn't match", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(false);

    await expect(service.login(loginData)).rejects.toMatchObject({
      statusCode: 401,
      errorCode: "INVALID_CREDENTIALS",
    });
  });

  test("returns sanitized user object without passwordHash", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(true);

    const result = await service.login(loginData);

    expect(result.user).not.toHaveProperty("passwordHash");
    expect(result.user).toHaveProperty("id");
    expect(result.user).toHaveProperty("username");
    expect(result.user).toHaveProperty("mobile");
    expect(result.user).toHaveProperty("email");
    expect(result.user).toHaveProperty("firstName");
    expect(result.user).toHaveProperty("lastName");
    expect(result.user).toHaveProperty("role", null);
    expect(result.user).toHaveProperty("subgroups", []);
    expect(result.user).toHaveProperty("permissions", null);
    expect(result.user).toHaveProperty("isActive", true);
  });

  test("logs in successfully when user has role=null and returns subgroups + permissions", async () => {
    const pendingUserWithSubgroup = {
      ...mockDbUser,
      role: null,
      subgroups: [
        {
          id: 2,
          name: "Physics",
          slug: "physics",
          canViewAllCategories: false,
          isActive: true,
        },
      ],
      permissions: null,
    };
    mockUserRepository.findByIdentifier.mockResolvedValue(
      pendingUserWithSubgroup,
    );
    mockComparePassword.mockResolvedValue(true);

    const result = await service.login(loginData);

    expect(result.user.role).toBeNull();
    expect(result.user.subgroups).toEqual(pendingUserWithSubgroup.subgroups);
    expect(result.user.permissions).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════
// resetPassword
// ═══════════════════════════════════════════════════════════════

describe("AuthService.resetPassword", () => {
  const resetData = {
    currentPassword: "oldPassword",
    newPassword: "newPassword123",
  };

  test("resets password when current password is correct", async () => {
    mockUserRepository.findByIdWithPassword.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(true);

    const result = await service.resetPassword(1, resetData);

    expect(result).toEqual({ success: true });
    expect(mockUserRepository.updatePassword).toHaveBeenCalledWith(
      1,
      "$2b$10$hashedpassword",
    );
  });

  test("throws AuthError(404, USER_NOT_FOUND) when user doesn't exist", async () => {
    mockUserRepository.findByIdWithPassword.mockResolvedValue(null);

    await expect(service.resetPassword(999, resetData)).rejects.toMatchObject({
      statusCode: 404,
      errorCode: "USER_NOT_FOUND",
    });
  });

  test("throws AuthError(400, INCORRECT_PASSWORD) when current password wrong", async () => {
    mockUserRepository.findByIdWithPassword.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(false);

    await expect(service.resetPassword(1, resetData)).rejects.toMatchObject({
      statusCode: 400,
      errorCode: "INCORRECT_PASSWORD",
    });
  });

  test("calls hashPassword with new password", async () => {
    mockUserRepository.findByIdWithPassword.mockResolvedValue(mockDbUser);
    mockComparePassword.mockResolvedValue(true);

    await service.resetPassword(1, resetData);

    expect(mockHashPassword).toHaveBeenCalledWith("newPassword123");
  });
});

// ═══════════════════════════════════════════════════════════════
// forgotPassword
// ═══════════════════════════════════════════════════════════════

describe("AuthService.forgotPassword", () => {
  test("updates password when user found by identifier", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDbUser);

    const result = await service.forgotPassword({
      identifier: "test_user",
      newPassword: "brandNewPass",
    });

    expect(result).toEqual({ success: true });
    expect(mockUserRepository.updatePassword).toHaveBeenCalledWith(
      mockDbUser.id,
      "$2b$10$hashedpassword",
    );
  });

  test("throws AuthError(404, USER_NOT_FOUND) when identifier matches no user", async () => {
    mockUserRepository.findByIdentifier.mockResolvedValue(null);

    await expect(
      service.forgotPassword({
        identifier: "nonexistent",
        newPassword: "newPass123",
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      errorCode: "USER_NOT_FOUND",
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// seedInitialSuperAdmin
// ═══════════════════════════════════════════════════════════════

describe("AuthService.seedInitialSuperAdmin", () => {
  test("creates SUPER_ADMIN from env config when none exists", async () => {
    mockUserRepository.findSuperAdmin.mockResolvedValue(null);
    mockUserRepository.findByIdentifier.mockResolvedValue(null);

    await service.seedInitialSuperAdmin();

    expect(mockHashPassword).toHaveBeenCalledWith(
      mockEnv.SUPER_ADMIN_INITIAL_PASSWORD,
    );
    expect(mockUserRepository.create).toHaveBeenCalledWith({
      username: "seed_admin",
      mobile: "09120000000",
      email: "seed_admin@university.ac.ir",
      firstName: "مدیر",
      lastName: "سیستم",
      passwordHash: "$2b$10$hashedpassword",
      role: "SUPER_ADMIN",
    });
  });

  test("does nothing when a SUPER_ADMIN already exists", async () => {
    mockUserRepository.findSuperAdmin.mockResolvedValue(mockDbUser);

    await service.seedInitialSuperAdmin();

    expect(mockUserRepository.findByIdentifier).not.toHaveBeenCalled();
    expect(mockUserRepository.create).not.toHaveBeenCalled();
  });

  test("does nothing when username is already taken by a non-admin user", async () => {
    mockUserRepository.findSuperAdmin.mockResolvedValue(null);
    mockUserRepository.findByIdentifier.mockResolvedValue(mockDbUser);

    await service.seedInitialSuperAdmin();

    expect(mockUserRepository.create).not.toHaveBeenCalled();
  });

  test("falls back to default email when env email is unset", async () => {
    mockEnv.SUPER_ADMIN_INITIAL_EMAIL = "";
    mockUserRepository.findSuperAdmin.mockResolvedValue(null);
    mockUserRepository.findByIdentifier.mockResolvedValue(null);

    await service.seedInitialSuperAdmin();

    expect(mockUserRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "superadmin@university.ac.ir",
      }),
    );

    // Restore for other tests in this describe
    mockEnv.SUPER_ADMIN_INITIAL_EMAIL = "seed_admin@university.ac.ir";
  });
});

// ═══════════════════════════════════════════════════════════════
// getProfile
// ═══════════════════════════════════════════════════════════════

describe("AuthService.getProfile", () => {
  test("returns user profile when found (including role, subgroups, permissions)", async () => {
    const profileUser = {
      id: 1,
      username: "test_user",
      mobile: "09123456789",
      email: "test@university.ac.ir",
      firstName: "علیرضا",
      lastName: "علیزاده",
      role: null,
      subgroups: [],
      permissions: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockUserRepository.findById.mockResolvedValue(profileUser);

    const result = await service.getProfile(1);

    expect(result).toEqual(profileUser);
    expect(result.role).toBeNull();
    expect(result.subgroups).toEqual([]);
    expect(result.permissions).toBeNull();
  });

  test("throws AuthError(404, USER_NOT_FOUND) when not found", async () => {
    mockUserRepository.findById.mockResolvedValue(null);

    await expect(service.getProfile(999)).rejects.toMatchObject({
      statusCode: 404,
      errorCode: "USER_NOT_FOUND",
    });
  });
});
