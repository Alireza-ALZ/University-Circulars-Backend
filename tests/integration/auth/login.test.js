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
  await registerUser(app);
});

afterAll(async () => {
  await cleanDatabase();
  await prismaTest.$disconnect();
});

describe("POST /api/v1/auth/login", () => {
  // ── Happy path ──────────────────────────────────────────────

  test("login with username returns 200 + token + user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.username, password: validUser.password })
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data).toHaveProperty("user");
    expect(res.body.data.user.username).toBe(validUser.username);
    expect(res.body.data.user.role).toBeNull();
    expect(res.body.data.user.subgroups).toEqual([]);
    expect(res.body.data.user.permissions).toBeNull();
    expect(res.body.message).toBe("Logged in successfully");
  });

  test("login with mobile number returns 200 + token + user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.mobile, password: validUser.password })
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data.user.mobile).toBe(validUser.mobile);
  });

  test("returned token is a valid JWT", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.username, password: validUser.password })
      .expect(200);

    const { token } = res.body.data;
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  test("returned user does not contain passwordHash", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.username, password: validUser.password })
      .expect(200);

    expect(res.body.data.user).not.toHaveProperty("passwordHash");
  });

  // ── Auth errors ─────────────────────────────────────────────

  test("wrong password returns 401 'Invalid credentials'", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.username, password: "wrongPassword" })
      .expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(res.body.message).toBe("Invalid credentials");
  });

  test("non-existent username returns 401 (no user enumeration)", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "nonexistent_user", password: "anything" })
      .expect(401);

    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
    // Same generic message — no indication whether user exists
    expect(res.body.message).toBe("Invalid credentials");
  });

  test("non-existent mobile returns 401 (same message as wrong password)", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "09000000000", password: "anything" })
      .expect(401);

    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  test("deactivated user returns 403 ACCOUNT_DEACTIVATED", async () => {
    await prismaTest.user.updateMany({
      where: { username: validUser.username },
      data: { isActive: false },
    });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: validUser.username, password: validUser.password })
      .expect(403);

    expect(res.body.error.code).toBe("ACCOUNT_DEACTIVATED");
  });

  // ── Validation errors ──────────────────────────────────────

  test("empty body returns 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({})
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // ── Edge cases ─────────────────────────────────────────────

  test("whitespace-only identifier is trimmed and rejected", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ identifier: "   ", password: "password123" })
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("SQL injection attempt in identifier is handled safely", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({
      identifier: "' OR '1'='1' --",
      password: "password123",
    });

    expect([400, 401]).toContain(res.statusCode);
    expect(res.body.success).toBe(false);
  });
});
