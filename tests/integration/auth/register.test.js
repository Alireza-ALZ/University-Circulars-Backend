import request from "supertest";
import dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

const { default: app } = await import("../../../src/app.js");

import { prismaTest } from "../../helpers/prisma-test.js";
import { cleanDatabase } from "../../helpers/db-cleanup.js";
import { validUser, validUser2 } from "../../helpers/fixtures.js";
import { expectEnvelope } from "../../helpers/auth-helpers.js";

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prismaTest.$disconnect();
});

describe("POST /api/v1/auth/register", () => {
  // ── Happy path ──────────────────────────────────────────────

  test("registers a new user and returns 201 with token + user", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser)
      .expect(201);

    expectEnvelope(res.body, { success: true, statusCode: 201 });
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data).toHaveProperty("user");
    expect(res.body.message).toBe("User registered successfully");
  });

  test("returned user has correct fields", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser)
      .expect(201);

    const { user } = res.body.data;
    expect(user).toHaveProperty("id");
    expect(user.username).toBe(validUser.username);
    expect(user.mobile).toBe(validUser.mobile);
    expect(user.email).toBe(validUser.email);
    expect(user.firstName).toBe(validUser.firstName);
    expect(user.lastName).toBe(validUser.lastName);
    expect(user.role).toBeNull();
    expect(user.subgroups).toEqual([]);
    expect(user.isActive).toBe(true);
  });

  test("returned token is a valid JWT string", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser)
      .expect(201);

    const { token } = res.body.data;
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  test("password is NOT in the response anywhere", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send(validUser)
      .expect(201);

    const body = JSON.stringify(res.body);
    expect(body).not.toContain("passwordHash");
    expect(body).not.toContain(validUser.password);
  });

  // ── Validation errors (400) ─────────────────────────────────

  test("rejects empty body with 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({})
      .expect(400);

    expectEnvelope(res.body, { success: false, statusCode: 400 });
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  // ── Conflict errors (409) ──────────────────────────────────

  test("returns 409 USERNAME_TAKEN for duplicate username", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...validUser2, username: validUser.username })
      .expect(409);

    expectEnvelope(res.body, { success: false, statusCode: 409 });
    expect(res.body.error.code).toBe("USERNAME_TAKEN");
  });

  test("returns 409 MOBILE_TAKEN for duplicate mobile", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...validUser2, mobile: validUser.mobile })
      .expect(409);

    expect(res.body.error.code).toBe("MOBILE_TAKEN");
  });

  test("returns 409 EMAIL_TAKEN for duplicate email", async () => {
    await request(app).post("/api/v1/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...validUser2, email: validUser.email })
      .expect(409);

    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  // ── Edge cases ─────────────────────────────────────────────

  test("extra fields in body (including role and subgroups) are ignored", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        ...validUser,
        role: "SUPER_ADMIN",
        subgroups: [1, 2],
        isAdmin: true,
      })
      .expect(201);

    expect(res.body.data.user.role).toBeNull();
    expect(res.body.data.user.subgroups).toEqual([]);
  });
});
