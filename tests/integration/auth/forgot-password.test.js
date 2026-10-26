import request from "supertest";
import dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

const { default: app } = await import("../../../src/app.js");

import { prismaTest } from "../../helpers/prisma-test.js";
import { cleanDatabase } from "../../helpers/db-cleanup.js";
import { validUser } from "../../helpers/fixtures.js";
import { registerUser, expectEnvelope } from "../../helpers/auth-helpers.js";

beforeEach(async () => {
  await cleanDatabase();
  await registerUser(app, validUser);
});

afterAll(async () => {
  await cleanDatabase();
  await prismaTest.$disconnect();
});

describe("POST /api/v1/auth/forgot-password", () => {
  const recoveredPassword = "recoveredPassword123";

  // ── Happy path ──────────────────────────────────────────────

  test("resets password using username identifier", async () => {
    const res = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({
        identifier: validUser.username,
        newPassword: recoveredPassword,
      })
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.message).toBe("Password updated successfully");

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        identifier: validUser.username,
        password: recoveredPassword,
      })
      .expect(200);

    expect(loginRes.body.success).toBe(true);
  });

  test("resets password using mobile identifier", async () => {
    const res = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({
        identifier: validUser.mobile,
        newPassword: recoveredPassword,
      })
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        identifier: validUser.mobile,
        password: recoveredPassword,
      })
      .expect(200);

    expect(loginRes.body.success).toBe(true);
  });

  // ── Error cases ─────────────────────────────────────────────

  test("returns 404 USER_NOT_FOUND when user does not exist", async () => {
    const res = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({
        identifier: "unknown_identifier_user",
        newPassword: recoveredPassword,
      })
      .expect(404);

    expectEnvelope(res.body, { success: false, statusCode: 404 });
    expect(res.body.error.code).toBe("USER_NOT_FOUND");
  });

  // ── Validation errors (400) ─────────────────────────────────

  test("returns 400 when body is empty", async () => {
    const res = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({})
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
