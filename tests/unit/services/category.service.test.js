import { jest } from "@jest/globals";

const mockCategoryRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  findByName: jest.fn(),
  findBySlug: jest.fn(),
  findConflicting: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

await jest.unstable_mockModule(
  "../../../src/repositories/category.repository.js",
  () => ({
    categoryRepository: mockCategoryRepository,
  }),
);

const mockAccessPolicy = {
  getCategoryVisibilityFilter: jest.fn(),
};

await jest.unstable_mockModule(
  "../../../src/policies/access.policy.js",
  () => ({
    accessPolicy: mockAccessPolicy,
  }),
);

const { categoryService, CategoryError } =
  await import("../../../src/services/category.service.js");

beforeEach(() => {
  jest.clearAllMocks();
});

const sampleCategory = {
  id: 1,
  name: "Academic Affairs",
  slug: "academic-affairs",
  description: "Academic circulars",
  isPublic: true,
  circularCount: 0,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

// ═══════════════════════════════════════════════════════════════
// listCategories
// ═══════════════════════════════════════════════════════════════

describe("CategoryService.listCategories", () => {
  test("computes visibility filter via accessPolicy and passes it to repository", async () => {
    const user = { id: 10, role: "USER", subgroups: [] };
    const filter = { mode: "SCOPED", subgroupIds: [] };
    mockAccessPolicy.getCategoryVisibilityFilter.mockReturnValue(filter);
    mockCategoryRepository.findAll.mockResolvedValue([sampleCategory]);

    const result = await categoryService.listCategories(user);

    expect(mockAccessPolicy.getCategoryVisibilityFilter).toHaveBeenCalledWith(
      user,
    );
    expect(mockCategoryRepository.findAll).toHaveBeenCalledWith(filter);
    expect(result).toEqual([sampleCategory]);
  });
});

// ═══════════════════════════════════════════════════════════════
// createCategory
// ═══════════════════════════════════════════════════════════════

describe("CategoryService.createCategory", () => {
  const createData = {
    name: "Academic Affairs",
    slug: "academic-affairs",
    description: "Academic circulars",
    isPublic: true,
  };

  test("creates category when name and slug are unique", async () => {
    mockCategoryRepository.findByName.mockResolvedValue(null);
    mockCategoryRepository.findBySlug.mockResolvedValue(null);
    mockCategoryRepository.create.mockResolvedValue(sampleCategory);

    const result = await categoryService.createCategory(createData);

    expect(mockCategoryRepository.findByName).toHaveBeenCalledWith(
      createData.name,
    );
    expect(mockCategoryRepository.findBySlug).toHaveBeenCalledWith(
      createData.slug,
    );
    expect(mockCategoryRepository.create).toHaveBeenCalledWith(createData);
    expect(result).toEqual(sampleCategory);
  });

  test("throws CategoryError(409, CATEGORY_NAME_TAKEN) when name already exists", async () => {
    mockCategoryRepository.findByName.mockResolvedValue(sampleCategory);

    await expect(categoryService.createCategory(createData)).rejects.toThrow(
      CategoryError,
    );
    await expect(
      categoryService.createCategory(createData),
    ).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "CATEGORY_NAME_TAKEN",
    });
    expect(mockCategoryRepository.create).not.toHaveBeenCalled();
  });

  test("throws CategoryError(409, CATEGORY_SLUG_TAKEN) when slug already exists", async () => {
    mockCategoryRepository.findByName.mockResolvedValue(null);
    mockCategoryRepository.findBySlug.mockResolvedValue(sampleCategory);

    await expect(
      categoryService.createCategory(createData),
    ).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "CATEGORY_SLUG_TAKEN",
    });
    expect(mockCategoryRepository.create).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// updateCategory
// ═══════════════════════════════════════════════════════════════

describe("CategoryService.updateCategory", () => {
  test("updates category when it exists and has no conflicts", async () => {
    const updated = { ...sampleCategory, name: "Updated Name" };
    mockCategoryRepository.findById.mockResolvedValue(sampleCategory);
    mockCategoryRepository.findConflicting.mockResolvedValue(null);
    mockCategoryRepository.update.mockResolvedValue(updated);

    const result = await categoryService.updateCategory(1, {
      name: "Updated Name",
    });

    expect(mockCategoryRepository.findById).toHaveBeenCalledWith(1);
    expect(mockCategoryRepository.findConflicting).toHaveBeenCalledWith({
      name: "Updated Name",
      slug: undefined,
      excludeId: 1,
    });
    expect(mockCategoryRepository.update).toHaveBeenCalledWith(1, {
      name: "Updated Name",
    });
    expect(result).toEqual(updated);
  });

  test("throws CategoryError(404, CATEGORY_NOT_FOUND) when category does not exist", async () => {
    mockCategoryRepository.findById.mockResolvedValue(null);

    await expect(
      categoryService.updateCategory(999, { name: "New" }),
    ).rejects.toMatchObject({
      statusCode: 404,
      errorCode: "CATEGORY_NOT_FOUND",
    });
    expect(mockCategoryRepository.update).not.toHaveBeenCalled();
  });

  test("throws CategoryError(409, CATEGORY_NAME_TAKEN) on conflicting name", async () => {
    mockCategoryRepository.findById.mockResolvedValue(sampleCategory);
    mockCategoryRepository.findConflicting.mockResolvedValue({
      id: 2,
      name: "Taken Name",
      slug: "other-slug",
    });

    await expect(
      categoryService.updateCategory(1, { name: "Taken Name" }),
    ).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "CATEGORY_NAME_TAKEN",
    });
  });

  test("throws CategoryError(409, CATEGORY_SLUG_TAKEN) on conflicting slug", async () => {
    mockCategoryRepository.findById.mockResolvedValue(sampleCategory);
    mockCategoryRepository.findConflicting.mockResolvedValue({
      id: 2,
      name: "Other Name",
      slug: "taken-slug",
    });

    await expect(
      categoryService.updateCategory(1, { slug: "taken-slug" }),
    ).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "CATEGORY_SLUG_TAKEN",
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// deleteCategory
// ═══════════════════════════════════════════════════════════════

describe("CategoryService.deleteCategory", () => {
  test("deletes category when found and has 0 circulars", async () => {
    mockCategoryRepository.findById.mockResolvedValue({
      ...sampleCategory,
      circularCount: 0,
    });
    mockCategoryRepository.delete.mockResolvedValue(undefined);

    await categoryService.deleteCategory(1);

    expect(mockCategoryRepository.findById).toHaveBeenCalledWith(1);
    expect(mockCategoryRepository.delete).toHaveBeenCalledWith(1);
  });

  test("throws CategoryError(404, CATEGORY_NOT_FOUND) when category does not exist", async () => {
    mockCategoryRepository.findById.mockResolvedValue(null);

    await expect(categoryService.deleteCategory(999)).rejects.toMatchObject({
      statusCode: 404,
      errorCode: "CATEGORY_NOT_FOUND",
    });
    expect(mockCategoryRepository.delete).not.toHaveBeenCalled();
  });

  test("throws CategoryError(409, CATEGORY_HAS_CIRCULARS) when category has circulars", async () => {
    mockCategoryRepository.findById.mockResolvedValue({
      ...sampleCategory,
      circularCount: 3,
    });

    await expect(categoryService.deleteCategory(1)).rejects.toMatchObject({
      statusCode: 409,
      errorCode: "CATEGORY_HAS_CIRCULARS",
    });
    expect(mockCategoryRepository.delete).not.toHaveBeenCalled();
  });
});
