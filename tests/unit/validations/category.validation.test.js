import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from "../../../src/validations/category.validation.js";

const validate = (schema, data) => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  return {
    success: !error,
    data: value,
    error: error
      ? error.details.map((d) => ({
          field: d.path.join("."),
          message: d.message,
        }))
      : null,
  };
};

// ═══════════════════════════════════════════════════════════════
// categoryIdParamSchema
// ═══════════════════════════════════════════════════════════════

describe("categoryIdParamSchema", () => {
  test("accepts positive integer and coerces string to number", () => {
    const result = validate(categoryIdParamSchema, { id: "7" });
    expect(result.success).toBe(true);
    expect(result.data.id).toBe(7);
  });

  test("rejects 0, negative numbers, floats, and non-numeric strings", () => {
    for (const id of [0, -5, 1.5, "abc", ""]) {
      const result = validate(categoryIdParamSchema, { id });
      expect(result.success).toBe(false);
    }
  });

  test("rejects missing id", () => {
    const result = validate(categoryIdParamSchema, {});
    expect(result.success).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════
// createCategorySchema
// ═══════════════════════════════════════════════════════════════

describe("createCategorySchema", () => {
  const validData = {
    name: "Academic Affairs",
    slug: "academic-affairs",
    description: "Official academic circulars",
    isPublic: true,
  };

  test("accepts valid category payload", () => {
    const result = validate(createCategorySchema, validData);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(validData);
  });

  test("defaults isPublic to false when omitted", () => {
    const result = validate(createCategorySchema, {
      name: "Faculty Only",
      slug: "faculty-only",
    });
    expect(result.success).toBe(true);
    expect(result.data.isPublic).toBe(false);
  });

  test("trims name, slug, description and lowercases slug", () => {
    const result = validate(createCategorySchema, {
      name: "  Research  ",
      slug: "  Research-Grants  ",
      description: "  Grants and funding  ",
    });
    expect(result.success).toBe(true);
    expect(result.data.name).toBe("Research");
    expect(result.data.slug).toBe("research-grants");
    expect(result.data.description).toBe("Grants and funding");
  });

  test("allows empty string or null description", () => {
    expect(
      validate(createCategorySchema, {
        name: "General",
        slug: "general",
        description: "",
      }).success,
    ).toBe(true);
    expect(
      validate(createCategorySchema, {
        name: "General",
        slug: "general",
        description: null,
      }).success,
    ).toBe(true);
  });

  test("rejects missing or invalid name", () => {
    expect(validate(createCategorySchema, { slug: "valid-slug" }).success).toBe(
      false,
    );
    expect(
      validate(createCategorySchema, { name: "A", slug: "valid-slug" }).success,
    ).toBe(false);
    expect(
      validate(createCategorySchema, {
        name: "a".repeat(101),
        slug: "valid-slug",
      }).success,
    ).toBe(false);
  });

  test("rejects missing or invalid slug", () => {
    expect(validate(createCategorySchema, { name: "Valid Name" }).success).toBe(
      false,
    );
    for (const badSlug of [
      "a",
      "invalid_slug",
      "invalid slug",
      "-leading",
      "trailing-",
      "double--hyphen",
      "a".repeat(101),
    ]) {
      expect(
        validate(createCategorySchema, { name: "Valid Name", slug: badSlug })
          .success,
      ).toBe(false);
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// updateCategorySchema
// ═══════════════════════════════════════════════════════════════

describe("updateCategorySchema", () => {
  test("accepts partial updates", () => {
    expect(
      validate(updateCategorySchema, { name: "Updated Name" }).success,
    ).toBe(true);
    expect(validate(updateCategorySchema, { isPublic: true }).success).toBe(
      true,
    );
    expect(validate(updateCategorySchema, { description: null }).success).toBe(
      true,
    );
  });

  test("rejects empty body", () => {
    const result = validate(updateCategorySchema, {});
    expect(result.success).toBe(false);
  });

  test("rejects invalid slug or name in update", () => {
    expect(validate(updateCategorySchema, { slug: "bad_slug" }).success).toBe(
      false,
    );
    expect(validate(updateCategorySchema, { name: "A" }).success).toBe(false);
  });
});
