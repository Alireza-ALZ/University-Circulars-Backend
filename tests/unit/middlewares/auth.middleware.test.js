import { jest } from "@jest/globals";
import {
  mockRequest,
  mockResponse,
  mockNext,
} from "../../helpers/mock-builders.js";

const mockVerifyToken = jest.fn();
await jest.unstable_mockModule("../../../src/utils/token.util.js", () => ({
  verifyToken: mockVerifyToken,
}));

const mockFindById = jest.fn();
await jest.unstable_mockModule(
  "../../../src/repositories/user.repository.js",
  () => ({
    userRepository: {
      findById: mockFindById,
    },
  }),
);

const { authenticateToken, optionalAuth, requireRole, requirePermission } =
  await import("../../../src/middlewares/auth.middleware.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// authenticateToken
// ═══════════════════════════════════════════════════════════════

describe("authenticateToken", () => {
  const activeUser = {
    id: 1,
    username: "test_user",
    mobile: "09123456789",
    email: "test@university.ac.ir",
    firstName: "علیرضا",
    lastName: "علیزاده",
    role: "USER",
    subgroups: [],
    permissions: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  test("calls next() and attaches req.user for valid token + active user", async () => {
    mockVerifyToken.mockReturnValue({ id: 1 });
    mockFindById.mockResolvedValue(activeUser);

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toBeDefined();
    expect(req.user.id).toBe(1);
    expect(req.user.username).toBe("test_user");
    expect(req.user.role).toBe("USER");
  });

  test("attaches correct fields to req.user", async () => {
    mockVerifyToken.mockReturnValue({ id: 1 });
    mockFindById.mockResolvedValue(activeUser);

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(req.user).toEqual({
      id: 1,
      username: "test_user",
      mobile: "09123456789",
      role: "USER",
      subgroups: [],
      permissions: null,
      isActive: true,
    });
  });

  test("allows role=null (pending) user and attaches subgroups on req.user", async () => {
    const subgroups = [
      {
        id: 10,
        name: "Engineering",
        slug: "engineering",
        canViewAllCategories: false,
        isActive: true,
      },
    ];
    mockVerifyToken.mockReturnValue({ id: 2 });
    mockFindById.mockResolvedValue({
      ...activeUser,
      id: 2,
      role: null,
      subgroups,
    });

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({
      id: 2,
      username: "test_user",
      mobile: "09123456789",
      role: null,
      subgroups,
      permissions: null,
      isActive: true,
    });
  });

  test("returns 401 when no Authorization header", async () => {
    const req = mockRequest({ headers: {} });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 401,
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when Authorization header doesn't start with 'Bearer '", async () => {
    const req = mockRequest({
      headers: { authorization: "Basic some-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when token is invalid (verifyToken throws)", async () => {
    mockVerifyToken.mockImplementation(() => {
      throw new Error("invalid token");
    });

    const req = mockRequest({
      headers: { authorization: "Bearer invalid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when user not found in DB (deleted account)", async () => {
    mockVerifyToken.mockReturnValue({ id: 999 });
    mockFindById.mockResolvedValue(null);

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    const body = res.json.mock.calls[0][0];
    expect(body.message).toContain("no longer exists");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 when user isActive is false (deactivated)", async () => {
    mockVerifyToken.mockReturnValue({ id: 1 });
    mockFindById.mockResolvedValue({
      ...activeUser,
      isActive: false,
    });

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("ACCOUNT_DEACTIVATED");
    expect(next).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// requireRole
// ═══════════════════════════════════════════════════════════════

describe("requireRole", () => {
  test("calls next() when user role is in allowedRoles", () => {
    const req = mockRequest({ user: { role: "ADMIN" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN", "SUPER_ADMIN"])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("returns 403 ROLE_PENDING_ASSIGNMENT when req.user.role is null", () => {
    const req = mockRequest({ user: { id: 1, role: null } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["USER", "ADMIN"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("ROLE_PENDING_ASSIGNMENT");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 ROLE_PENDING_ASSIGNMENT when req.user.role is undefined", () => {
    const req = mockRequest({ user: { id: 1 } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["USER"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("ROLE_PENDING_ASSIGNMENT");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 when user role is NOT in allowedRoles", () => {
    const req = mockRequest({ user: { role: "USER" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN", "SUPER_ADMIN"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("FORBIDDEN");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when req.user is undefined", () => {
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("works with single role array", () => {
    const req = mockRequest({ user: { role: "ADMIN" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN"])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("USER cannot access ADMIN-only route", () => {
    const req = mockRequest({ user: { role: "USER" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN"])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("ADMIN can access ADMIN+SUPER_ADMIN route", () => {
    const req = mockRequest({ user: { role: "ADMIN" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN", "SUPER_ADMIN"])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("SUPER_ADMIN can access ADMIN+SUPER_ADMIN route", () => {
    const req = mockRequest({ user: { role: "SUPER_ADMIN" } });
    const res = mockResponse();
    const next = mockNext();

    requireRole(["ADMIN", "SUPER_ADMIN"])(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// optionalAuth
// ═══════════════════════════════════════════════════════════════

describe("optionalAuth", () => {
  const activeUser = {
    id: 1,
    username: "test_user",
    mobile: "09123456789",
    email: "test@university.ac.ir",
    firstName: "علیرضا",
    lastName: "علیزاده",
    role: "USER",
    subgroups: [],
    permissions: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  test("sets req.user = null and calls next() when Authorization header is missing", async () => {
    const req = mockRequest({ headers: {} });
    const res = mockResponse();
    const next = mockNext();

    await optionalAuth(req, res, next);

    expect(req.user).toBeNull();
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("attaches req.user and calls next() for valid token + active user", async () => {
    mockVerifyToken.mockReturnValue({ id: 1 });
    mockFindById.mockResolvedValue(activeUser);

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await optionalAuth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({
      id: 1,
      username: "test_user",
      mobile: "09123456789",
      role: "USER",
      subgroups: [],
      permissions: null,
      isActive: true,
    });
  });

  test("returns 401 when token is invalid or expired", async () => {
    mockVerifyToken.mockImplementation(() => {
      throw new Error("invalid token");
    });

    const req = mockRequest({
      headers: { authorization: "Bearer invalid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await optionalAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when user is not found in DB", async () => {
    mockVerifyToken.mockReturnValue({ id: 999 });
    mockFindById.mockResolvedValue(null);

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await optionalAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 ACCOUNT_DEACTIVATED when user is deactivated", async () => {
    mockVerifyToken.mockReturnValue({ id: 1 });
    mockFindById.mockResolvedValue({
      ...activeUser,
      isActive: false,
    });

    const req = mockRequest({
      headers: { authorization: "Bearer valid-token" },
    });
    const res = mockResponse();
    const next = mockNext();

    await optionalAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("ACCOUNT_DEACTIVATED");
    expect(next).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// requirePermission
// ═══════════════════════════════════════════════════════════════

describe("requirePermission", () => {
  test("SUPER_ADMIN bypasses permission check even with null permissions", () => {
    const req = mockRequest({
      user: { id: 1, role: "SUPER_ADMIN", permissions: null },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("ADMIN with permission set to true passes", () => {
    const req = mockRequest({
      user: {
        id: 2,
        role: "ADMIN",
        permissions: { CAN_MANAGE_CATEGORIES: true },
      },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("ADMIN with permission set to false returns 403 INSUFFICIENT_PERMISSION", () => {
    const req = mockRequest({
      user: {
        id: 2,
        role: "ADMIN",
        permissions: { CAN_MANAGE_CATEGORIES: false },
      },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INSUFFICIENT_PERMISSION");
    expect(next).not.toHaveBeenCalled();
  });

  test("ADMIN with missing permission key returns 403 INSUFFICIENT_PERMISSION", () => {
    const req = mockRequest({
      user: {
        id: 2,
        role: "ADMIN",
        permissions: {},
      },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INSUFFICIENT_PERMISSION");
    expect(next).not.toHaveBeenCalled();
  });

  test("ADMIN with permissions = null returns 403 INSUFFICIENT_PERMISSION", () => {
    const req = mockRequest({
      user: {
        id: 2,
        role: "ADMIN",
        permissions: null,
      },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe("INSUFFICIENT_PERMISSION");
    expect(next).not.toHaveBeenCalled();
  });

  test("USER role returns 403", () => {
    const req = mockRequest({
      user: {
        id: 3,
        role: "USER",
        permissions: { CAN_MANAGE_CATEGORIES: true },
      },
    });
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when req.user is undefined", () => {
    const req = mockRequest();
    const res = mockResponse();
    const next = mockNext();

    requirePermission("CAN_MANAGE_CATEGORIES")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
