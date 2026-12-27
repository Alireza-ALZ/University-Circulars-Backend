import request from "supertest";
import dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

const { default: app } = await import("../../../src/app.js");

import { prismaTest } from "../../helpers/prisma-test.js";
import { cleanDatabase } from "../../helpers/db-cleanup.js";
import { authHeader, expectEnvelope } from "../../helpers/auth-helpers.js";
import { generateToken } from "../../../src/utils/token.util.js";
import { PERMISSIONS } from "../../../src/constants/permissions.js";

let userCounter = 0;

const createUserWithToken = async (overrides = {}) => {
  userCounter += 1;
  const user = await prismaTest.user.create({
    data: {
      username: `cat_user_${userCounter}`,
      mobile: `0912000${String(userCounter).padStart(4, "0")}`,
      email: `cat_user_${userCounter}@university.ac.ir`,
      firstName: "علی",
      lastName: "رضایی",
      passwordHash: "$2b$10$dummyhashfortestingonly1234567890",
      role: null,
      permissions: null,
      isActive: true,
      ...overrides,
    },
  });

  const token = generateToken({
    id: user.id,
    username: user.username,
    mobile: user.mobile,
    role: user.role,
  });

  return { user, token };
};

beforeEach(async () => {
  userCounter = 0;
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prismaTest.$disconnect();
});

// ═══════════════════════════════════════════════════════════════
// GET /api/v1/categories
// ═══════════════════════════════════════════════════════════════

describe("GET /api/v1/categories", () => {
  const seedCategoriesAndSubgroups = async () => {
    const publicCat = await prismaTest.category.create({
      data: {
        name: "Public Announcements",
        slug: "public-announcements",
        description: "Visible to everyone",
        isPublic: true,
      },
    });
    const csCat = await prismaTest.category.create({
      data: {
        name: "Computer Science",
        slug: "computer-science",
        description: "CS only",
        isPublic: false,
      },
    });
    const medCat = await prismaTest.category.create({
      data: {
        name: "Medical Faculty",
        slug: "medical-faculty",
        description: "Medical only",
        isPublic: false,
      },
    });

    const csSubgroup = await prismaTest.userSubgroup.create({
      data: {
        name: "CS Students",
        slug: "cs-students",
        canViewAllCategories: false,
        isActive: true,
      },
    });
    await prismaTest.subgroupCategoryAccess.create({
      data: {
        subgroupId: csSubgroup.id,
        categoryId: csCat.id,
      },
    });

    const allAccessSubgroup = await prismaTest.userSubgroup.create({
      data: {
        name: "University Senate",
        slug: "university-senate",
        canViewAllCategories: true,
        isActive: true,
      },
    });

    return { publicCat, csCat, medCat, csSubgroup, allAccessSubgroup };
  };

  test("guest (unauthenticated) receives only isPublic: true categories", async () => {
    const { publicCat } = await seedCategoriesAndSubgroups();

    const res = await request(app).get("/api/v1/categories").expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(publicCat.id);
    expect(res.body.data[0]).toHaveProperty("circularCount", 0);
  });

  test("returns 401 when invalid Bearer token is provided", async () => {
    const res = await request(app)
      .get("/api/v1/categories")
      .set({ Authorization: "Bearer invalid.jwt.token" })
      .expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
    expect(res.body.error.code).toBe("INVALID_OR_EXPIRED_TOKEN");
  });

  test("user with role: null receives only isPublic: true categories", async () => {
    const { publicCat } = await seedCategoriesAndSubgroups();
    const { token } = await createUserWithToken({ role: null });

    const res = await request(app)
      .get("/api/v1/categories")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(publicCat.id);
  });

  test("USER with restricted subgroup receives isPublic: true + assigned category only", async () => {
    const { publicCat, csCat, csSubgroup } = await seedCategoriesAndSubgroups();
    const { user, token } = await createUserWithToken({ role: "USER" });

    await prismaTest.userSubgroupAssignment.create({
      data: { userId: user.id, subgroupId: csSubgroup.id },
    });

    const res = await request(app)
      .get("/api/v1/categories")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    const ids = res.body.data.map((c) => c.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain(publicCat.id);
    expect(ids).toContain(csCat.id);
  });

  test("USER with canViewAllCategories: true subgroup receives all categories", async () => {
    const { allAccessSubgroup } = await seedCategoriesAndSubgroups();
    const { user, token } = await createUserWithToken({ role: "USER" });

    await prismaTest.userSubgroupAssignment.create({
      data: { userId: user.id, subgroupId: allAccessSubgroup.id },
    });

    const res = await request(app)
      .get("/api/v1/categories")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveLength(3);
  });

  test("ADMIN receives all categories", async () => {
    await seedCategoriesAndSubgroups();
    const { token } = await createUserWithToken({
      role: "ADMIN",
      permissions: {},
    });

    const res = await request(app)
      .get("/api/v1/categories")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveLength(3);
  });

  test("SUPER_ADMIN receives all categories", async () => {
    await seedCategoriesAndSubgroups();
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const res = await request(app)
      .get("/api/v1/categories")
      .set(authHeader(token))
      .expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.data).toHaveLength(3);
  });
});

// ═══════════════════════════════════════════════════════════════
// POST /api/v1/categories
// ═══════════════════════════════════════════════════════════════

describe("POST /api/v1/categories", () => {
  const validPayload = {
    name: "Academic Affairs",
    slug: "academic-affairs",
    description: "Academic circulars",
    isPublic: true,
  };

  test("returns 401 when unauthenticated", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .send(validPayload)
      .expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
  });

  test("returns 403 ROLE_PENDING_ASSIGNMENT for role: null", async () => {
    const { token } = await createUserWithToken({ role: null });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(403);

    expectEnvelope(res.body, { success: false, statusCode: 403 });
    expect(res.body.error.code).toBe("ROLE_PENDING_ASSIGNMENT");
  });

  test("returns 403 for USER", async () => {
    const { token } = await createUserWithToken({ role: "USER" });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(403);

    expectEnvelope(res.body, { success: false, statusCode: 403 });
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  test("returns 403 INSUFFICIENT_PERMISSION for ADMIN without CAN_MANAGE_CATEGORIES", async () => {
    const { token } = await createUserWithToken({
      role: "ADMIN",
      permissions: { [PERMISSIONS.CAN_MANAGE_CATEGORIES]: false },
    });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(403);

    expectEnvelope(res.body, { success: false, statusCode: 403 });
    expect(res.body.error.code).toBe("INSUFFICIENT_PERMISSION");
  });

  test("returns 201 for ADMIN with CAN_MANAGE_CATEGORIES: true", async () => {
    const { token } = await createUserWithToken({
      role: "ADMIN",
      permissions: { [PERMISSIONS.CAN_MANAGE_CATEGORIES]: true },
    });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(201);

    expectEnvelope(res.body, { success: true, statusCode: 201 });
    expect(res.body.data).toMatchObject({
      name: validPayload.name,
      slug: validPayload.slug,
      description: validPayload.description,
      isPublic: true,
      circularCount: 0,
    });
  });

  test("returns 201 for SUPER_ADMIN", async () => {
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(201);

    expectEnvelope(res.body, { success: true, statusCode: 201 });
    expect(res.body.data.slug).toBe(validPayload.slug);
  });

  test("returns 409 for duplicate name or slug", async () => {
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send(validPayload)
      .expect(201);

    const dupNameRes = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send({ ...validPayload, slug: "another-slug" })
      .expect(409);

    expectEnvelope(dupNameRes.body, { success: false, statusCode: 409 });
    expect(dupNameRes.body.error.code).toBe("CATEGORY_NAME_TAKEN");

    const dupSlugRes = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send({ ...validPayload, name: "Another Name" })
      .expect(409);

    expectEnvelope(dupSlugRes.body, { success: false, statusCode: 409 });
    expect(dupSlugRes.body.error.code).toBe("CATEGORY_SLUG_TAKEN");
  });

  test("returns 400 for invalid body", async () => {
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const res = await request(app)
      .post("/api/v1/categories")
      .set(authHeader(token))
      .send({ name: "A", slug: "invalid slug!" })
      .expect(400);

    expectEnvelope(res.body, { success: false, statusCode: 400 });
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

// ═══════════════════════════════════════════════════════════════
// PUT /api/v1/categories/:id
// ═══════════════════════════════════════════════════════════════

describe("PUT /api/v1/categories/:id", () => {
  test("returns 401 when unauthenticated", async () => {
    const res = await request(app)
      .put("/api/v1/categories/1")
      .send({ name: "Updated" })
      .expect(401);

    expectEnvelope(res.body, { success: false, statusCode: 401 });
  });

  test("returns 403 ROLE_PENDING_ASSIGNMENT for role: null", async () => {
    const { token } = await createUserWithToken({ role: null });

    const res = await request(app)
      .put("/api/v1/categories/1")
      .set(authHeader(token))
      .send({ name: "Updated" })
      .expect(403);

    expect(res.body.error.code).toBe("ROLE_PENDING_ASSIGNMENT");
  });

  test("returns 403 for USER and 403 INSUFFICIENT_PERMISSION for ADMIN without permission", async () => {
    const { token: userToken } = await createUserWithToken({ role: "USER" });
    const { token: adminToken } = await createUserWithToken({
      role: "ADMIN",
      permissions: null,
    });

    await request(app)
      .put("/api/v1/categories/1")
      .set(authHeader(userToken))
      .send({ name: "Updated" })
      .expect(403);

    const adminRes = await request(app)
      .put("/api/v1/categories/1")
      .set(authHeader(adminToken))
      .send({ name: "Updated" })
      .expect(403);

    expect(adminRes.body.error.code).toBe("INSUFFICIENT_PERMISSION");
  });

  test("updates category with 200 for ADMIN with permission and SUPER_ADMIN", async () => {
    const category = await prismaTest.category.create({
      data: { name: "Original", slug: "original", isPublic: false },
    });

    const { token: adminToken } = await createUserWithToken({
      role: "ADMIN",
      permissions: { [PERMISSIONS.CAN_MANAGE_CATEGORIES]: true },
    });
    const { token: superToken } = await createUserWithToken({
      role: "SUPER_ADMIN",
    });

    const res1 = await request(app)
      .put(`/api/v1/categories/${category.id}`)
      .set(authHeader(adminToken))
      .send({ name: "Updated By Admin", isPublic: true })
      .expect(200);

    expectEnvelope(res1.body, { success: true, statusCode: 200 });
    expect(res1.body.data.name).toBe("Updated By Admin");
    expect(res1.body.data.isPublic).toBe(true);

    const res2 = await request(app)
      .put(`/api/v1/categories/${category.id}`)
      .set(authHeader(superToken))
      .send({ slug: "updated-slug" })
      .expect(200);

    expectEnvelope(res2.body, { success: true, statusCode: 200 });
    expect(res2.body.data.slug).toBe("updated-slug");
  });

  test("returns 404 for missing id and 400 for invalid id/body", async () => {
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const notFoundRes = await request(app)
      .put("/api/v1/categories/99999")
      .set(authHeader(token))
      .send({ name: "Missing" })
      .expect(404);

    expectEnvelope(notFoundRes.body, { success: false, statusCode: 404 });
    expect(notFoundRes.body.error.code).toBe("CATEGORY_NOT_FOUND");

    await request(app)
      .put("/api/v1/categories/abc")
      .set(authHeader(token))
      .send({ name: "Invalid Param" })
      .expect(400);

    await request(app)
      .put("/api/v1/categories/1")
      .set(authHeader(token))
      .send({})
      .expect(400);
  });

  test("returns 409 for duplicate name/slug on update", async () => {
    const cat1 = await prismaTest.category.create({
      data: { name: "First", slug: "first", isPublic: true },
    });
    const cat2 = await prismaTest.category.create({
      data: { name: "Second", slug: "second", isPublic: true },
    });

    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const dupNameRes = await request(app)
      .put(`/api/v1/categories/${cat2.id}`)
      .set(authHeader(token))
      .send({ name: cat1.name })
      .expect(409);

    expect(dupNameRes.body.error.code).toBe("CATEGORY_NAME_TAKEN");

    const dupSlugRes = await request(app)
      .put(`/api/v1/categories/${cat2.id}`)
      .set(authHeader(token))
      .send({ slug: cat1.slug })
      .expect(409);

    expect(dupSlugRes.body.error.code).toBe("CATEGORY_SLUG_TAKEN");
  });
});

// ═══════════════════════════════════════════════════════════════
// DELETE /api/v1/categories/:id
// ═══════════════════════════════════════════════════════════════

describe("DELETE /api/v1/categories/:id", () => {
  test("returns 401 when unauthenticated", async () => {
    await request(app).delete("/api/v1/categories/1").expect(401);
  });

  test("returns 403 for role: null, USER, and ADMIN without permission", async () => {
    const { token: pendingToken } = await createUserWithToken({ role: null });
    const { token: userToken } = await createUserWithToken({ role: "USER" });
    const { token: adminToken } = await createUserWithToken({
      role: "ADMIN",
      permissions: { [PERMISSIONS.CAN_MANAGE_CATEGORIES]: false },
    });

    const pendingRes = await request(app)
      .delete("/api/v1/categories/1")
      .set(authHeader(pendingToken))
      .expect(403);
    expect(pendingRes.body.error.code).toBe("ROLE_PENDING_ASSIGNMENT");

    await request(app)
      .delete("/api/v1/categories/1")
      .set(authHeader(userToken))
      .expect(403);

    const adminRes = await request(app)
      .delete("/api/v1/categories/1")
      .set(authHeader(adminToken))
      .expect(403);
    expect(adminRes.body.error.code).toBe("INSUFFICIENT_PERMISSION");
  });

  test("deletes category with 200 for ADMIN with permission and SUPER_ADMIN", async () => {
    const cat1 = await prismaTest.category.create({
      data: { name: "Delete Me 1", slug: "delete-me-1", isPublic: true },
    });
    const cat2 = await prismaTest.category.create({
      data: { name: "Delete Me 2", slug: "delete-me-2", isPublic: false },
    });

    const { token: adminToken } = await createUserWithToken({
      role: "ADMIN",
      permissions: { [PERMISSIONS.CAN_MANAGE_CATEGORIES]: true },
    });
    const { token: superToken } = await createUserWithToken({
      role: "SUPER_ADMIN",
    });

    const res1 = await request(app)
      .delete(`/api/v1/categories/${cat1.id}`)
      .set(authHeader(adminToken))
      .expect(200);
    expectEnvelope(res1.body, { success: true, statusCode: 200 });

    const res2 = await request(app)
      .delete(`/api/v1/categories/${cat2.id}`)
      .set(authHeader(superToken))
      .expect(200);
    expectEnvelope(res2.body, { success: true, statusCode: 200 });
  });

  test("returns 404 for missing id and 400 for invalid id", async () => {
    const { token } = await createUserWithToken({ role: "SUPER_ADMIN" });

    const notFoundRes = await request(app)
      .delete("/api/v1/categories/99999")
      .set(authHeader(token))
      .expect(404);
    expect(notFoundRes.body.error.code).toBe("CATEGORY_NOT_FOUND");

    await request(app)
      .delete("/api/v1/categories/invalid")
      .set(authHeader(token))
      .expect(400);
  });

  test("returns 409 CATEGORY_HAS_CIRCULARS when deleting a category with an attached circular", async () => {
    const { user, token } = await createUserWithToken({ role: "SUPER_ADMIN" });
    const category = await prismaTest.category.create({
      data: { name: "Has Circular", slug: "has-circular", isPublic: true },
    });

    await prismaTest.circular.create({
      data: {
        title: "Exam Schedule",
        circularNumber: "CIR-2026-001",
        issueDate: new Date("2026-01-15T00:00:00.000Z"),
        categoryId: category.id,
        summary: "Final exam schedule",
        issuingAuthority: "Education Office",
        fileUrl: "/uploads/circulars/test.pdf",
        fileName: "test.pdf",
        fileSize: 1024,
        mimeType: "application/pdf",
        createdById: user.id,
      },
    });

    const res = await request(app)
      .delete(`/api/v1/categories/${category.id}`)
      .set(authHeader(token))
      .expect(409);

    expectEnvelope(res.body, { success: false, statusCode: 409 });
    expect(res.body.error.code).toBe("CATEGORY_HAS_CIRCULARS");
  });
});
