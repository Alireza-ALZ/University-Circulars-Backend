import { jest } from "@jest/globals";
import {
  mockRequest,
  mockResponse,
  mockNext,
} from "../../helpers/mock-builders.js";

class MockCategoryError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

const mockCategoryService = {
  listCategories: jest.fn(),
  createCategory: jest.fn(),
  updateCategory: jest.fn(),
  deleteCategory: jest.fn(),
};

await jest.unstable_mockModule(
  "../../../src/services/category.service.js",
  () => ({
    CategoryError: MockCategoryError,
    categoryService: mockCategoryService,
  }),
);

const { categoryController } =
  await import("../../../src/controllers/category.controller.js");

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// list
// ═══════════════════════════════════════════════════════════════

describe("CategoryController.list", () => {
  test("calls service.listCategories(req.user) and returns 200", async () => {
    const categories = [{ id: 1, name: "Public", slug: "public" }];
    mockCategoryService.listCategories.mockResolvedValue(categories);

    const req = mockRequest({ user: { id: 2, role: "USER" } });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.list(req, res, next);

    expect(mockCategoryService.listCategories).toHaveBeenCalledWith(req.user);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 200,
        data: categories,
      }),
    );
  });

  test("forwards unexpected errors to next(error)", async () => {
    const err = new Error("DB failure");
    mockCategoryService.listCategories.mockRejectedValue(err);

    const req = mockRequest({ user: null });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.list(req, res, next);

    expect(next).toHaveBeenCalledWith(err);
  });
});

// ═══════════════════════════════════════════════════════════════
// create
// ═══════════════════════════════════════════════════════════════

describe("CategoryController.create", () => {
  test("calls service.createCategory and returns 201", async () => {
    const created = { id: 1, name: "Research", slug: "research" };
    mockCategoryService.createCategory.mockResolvedValue(created);

    const req = mockRequest({
      body: { name: "Research", slug: "research", isPublic: false },
    });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.create(req, res, next);

    expect(mockCategoryService.createCategory).toHaveBeenCalledWith(req.body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 201,
        data: created,
      }),
    );
  });

  test("returns error response when CategoryError is thrown", async () => {
    mockCategoryService.createCategory.mockRejectedValue(
      new MockCategoryError("Name taken", 409, "CATEGORY_NAME_TAKEN"),
    );

    const req = mockRequest({ body: { name: "Research", slug: "research" } });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.create(req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 409,
        error: expect.objectContaining({ code: "CATEGORY_NAME_TAKEN" }),
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// update
// ═══════════════════════════════════════════════════════════════

describe("CategoryController.update", () => {
  test("calls service.updateCategory with id and body and returns 200", async () => {
    const updated = { id: 5, name: "Updated", slug: "updated" };
    mockCategoryService.updateCategory.mockResolvedValue(updated);

    const req = mockRequest({
      params: { id: 5 },
      body: { name: "Updated" },
    });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.update(req, res, next);

    expect(mockCategoryService.updateCategory).toHaveBeenCalledWith(5, {
      name: "Updated",
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 200,
        data: updated,
      }),
    );
  });

  test("handles CategoryError (404/409)", async () => {
    mockCategoryService.updateCategory.mockRejectedValue(
      new MockCategoryError("Not found", 404, "CATEGORY_NOT_FOUND"),
    );

    const req = mockRequest({ params: { id: 999 }, body: { name: "X" } });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.update(req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// remove
// ═══════════════════════════════════════════════════════════════

describe("CategoryController.remove", () => {
  test("calls service.deleteCategory and returns 200", async () => {
    mockCategoryService.deleteCategory.mockResolvedValue(undefined);

    const req = mockRequest({ params: { id: 3 } });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.remove(req, res, next);

    expect(mockCategoryService.deleteCategory).toHaveBeenCalledWith(3);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        statusCode: 200,
      }),
    );
  });

  test("handles CategoryError when category has circulars (409)", async () => {
    mockCategoryService.deleteCategory.mockRejectedValue(
      new MockCategoryError("Has circulars", 409, "CATEGORY_HAS_CIRCULARS"),
    );

    const req = mockRequest({ params: { id: 3 } });
    const res = mockResponse();
    const next = mockNext();

    await categoryController.remove(req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 409,
        error: expect.objectContaining({ code: "CATEGORY_HAS_CIRCULARS" }),
      }),
    );
    expect(next).not.toHaveBeenCalled();
  });
});
