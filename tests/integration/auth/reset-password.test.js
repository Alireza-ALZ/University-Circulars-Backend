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

describe("POST /api/v1/auth/reset-password", () => {
  const newPassword = "newSecurePassword123";

  // ── Happy path ──────────────────────────────────────────────

  test("authenticated user resets password successfully with 200", async () => {
    const token = await getAuthToken(app, validUser);

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set(authHeader(token))
      .send({
        currentPassword: validUser.password,
        newPassword,
      })
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.message).toBe("Password reset successfully");

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        identifier: validUser.username,
        password: newPassword,
      })
      .expect(200);

    expect(loginRes.body.success).toBe(true);

    await request(app)
      .post("/api/v1/auth/login")
      .send({
        identifier: validUser.username,
        password: validUser.password,
      })
      .expect(401);
  });

  // ── Authentication errors (401) ─────────────────────────────

  test("returns 401 when Authorization header is missing", async () => {
    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        currentPassword: validUser.password,
        newPassword,
      })
      .expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  test("returns 401 when Authorization header is invalid format", async () => {
    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set({ Authorization: "InvalidToken" })
      .send({
        currentPassword: validUser.password,
        newPassword,
      })
      .expect(401);

    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  test("returns 401 when token is tampered/invalid", async () => {
    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set({ Authorization: "Bearer malformed.jwt.token" })
      .send({
        currentPassword: validUser.password,
        newPassword,
      })
      .expect(401);

    expect(res.body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  // ── Business logic errors (400) ─────────────────────────────

  test("returns 400 INCORRECT_PASSWORD when current password does not match", async () => {
    const token = await getAuthToken(app, validUser);

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set(authHeader(token))
      .send({
        currentPassword: "wrongCurrentPassword",
        newPassword,
      })
      .expect(400);

    expectEnvelope(res.body, { success: false, statusCode: 400 });
    expect(res.body.error.code).toBe("INCORRECT_PASSWORD");
  });

  // ── Validation errors (400) ─────────────────────────────────

  test("returns 400 when newPassword is missing", async () => {
    const token = await getAuthToken(app, validUser);

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set(authHeader(token))
      .send({
        currentPassword: validUser.password,
      })
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // ── Edge cases ──────────────────────────────────────────────

  test("returns 403 when user account has been deactivated", async () => {
    const token = await getAuthToken(app, validUser);

    await prismaTest.user.updateMany({
      where: { username: validUser.username },
      data: { isActive: false },
    });

    const res = await request(app)
      .post("/api/v1/auth/reset-password")
      .set(authHeader(token))
      .send({
        currentPassword: validUser.password,
        newPassword,
      })
      .expect(403);

    expect(res.body.error.code).toBe("ACCOUNT_DEACTIVATED");
  });
});
