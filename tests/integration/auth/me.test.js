import request from "supertest";
import dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

const { default: app } = await import("../../../src/app.js");

import { prismaTest } from "../../helpers/prisma-test.js";
import { cleanDatabase } from "../../helpers/db-cleanup.js";
import { validUser } from "../../helpers/fixtures.js";
import {
  getAuthToken,
  authHeader,
  expectEnvelope,
} from "../../helpers/auth-helpers.js";

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prismaTest.$disconnect();
});

describe("GET /api/v1/auth/me", () => {
  // ── Happy path ──────────────────────────────────────────────

  test("returns profile of authenticated user with 200", async () => {
    const token = await getAuthToken(app, validUser);

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.message).toBe("Profile retrieved successfully");

    const profile = res.body.data;
    expect(profile).toHaveProperty("id");
    expect(profile.username).toBe(validUser.username);
    expect(profile.mobile).toBe(validUser.mobile);
    expect(profile.email).toBe(validUser.email);
    expect(profile.firstName).toBe(validUser.firstName);
    expect(profile.lastName).toBe(validUser.lastName);
    expect(profile.role).toBeNull();
    expect(profile.subgroups).toEqual([]);
    expect(profile.permissions).toBeNull();
    expect(profile.isActive).toBe(true);
    expect(profile).toHaveProperty("createdAt");
    expect(profile).toHaveProperty("updatedAt");
    expect(profile).not.toHaveProperty("passwordHash");
  });

  test("returns active assigned subgroups for authenticated user", async () => {
    const token = await getAuthToken(app, validUser);

    const user = await prismaTest.user.findUnique({
      where: { username: validUser.username },
    });
    const activeSubgroup = await prismaTest.userSubgroup.create({
      data: {
        name: "Computer Science",
        slug: "computer-science",
        canViewAllCategories: false,
        isActive: true,
      },
    });
    await prismaTest.userSubgroupAssignment.create({
      data: {
        userId: user.id,
        subgroupId: activeSubgroup.id,
      },
    });

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data.subgroups).toEqual([
      {
        id: activeSubgroup.id,
        name: "Computer Science",
        slug: "computer-science",
        canViewAllCategories: false,
        isActive: true,
      },
    ]);
  });

  // ── Authentication errors (401) ─────────────────────────────

  test("returns 401 when Authorization header is missing", async () => {
    const res = await request(app).get("/api/v1/auth/me").expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  test("returns 401 when Authorization header does not start with Bearer", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set({ Authorization: "Token xyz123" })
      .expect(401);

    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  test("returns 401 when token is invalid or expired", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set({ Authorization: "Bearer bad.token.value" })
      .expect(401);

    expect(res.body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  test("returns 401 when authenticated user was deleted from DB", async () => {
    const token = await getAuthToken(app, validUser);

    await cleanDatabase();

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set(authHeader(token))
      .expect(401);

    expect(res.body.error.code).toBe("UNAUTHORIZED");
    expect(res.body.message).toContain("no longer exists");
  });

  test("returns 403 when user is deactivated", async () => {
    const token = await getAuthToken(app, validUser);

    await prismaTest.user.updateMany({
      where: { username: validUser.username },
      data: { isActive: false },
    });

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set(authHeader(token))
      .expect(403);

    expect(res.body.error.code).toBe("ACCOUNT_DEACTIVATED");
  });
});
