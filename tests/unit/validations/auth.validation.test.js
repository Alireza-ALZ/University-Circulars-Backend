import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  forgotPasswordSchema,
} from "../../../src/validations/auth.validation.js";

// Helper to validate using Joi schema and return standard result shape
const validate = (schema, data) => {
  const { error, value } = schema.validate(data, { abortEarly: false });
  return {
    success: !error,
    data: value,
    error: error
      ? {
          errors: error.details.map((d) => ({
            message: d.message,
            path: d.path,
          })),
        }
      : null,
  };
};

// ═══════════════════════════════════════════════════════════════
// registerSchema
// ═══════════════════════════════════════════════════════════════

describe("registerSchema", () => {
  const validData = {
    username: "test_user",
    mobile: "09123456789",
    email: "test@university.ac.ir",
    firstName: "علیرضا",
    lastName: "علیزاده",
    password: "Password@123",
  };

  // ── Happy path ────────────────────────────────────────────

  test("accepts valid registration data", () => {
    const result = validate(registerSchema, validData);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      username: "test_user",
      mobile: "09123456789",
      firstName: "علیرضا",
      lastName: "علیزاده",
    });
  });

  test("trims whitespace from all string fields", () => {
    const result = validate(registerSchema, {
      ...validData,
      username: "  test_user  ",
      mobile: " 09123456789 ",
      email: "  Test@University.ac.ir  ",
      firstName: "  علیرضا  ",
    });
    expect(result.success).toBe(true);
    expect(result.data.username).toBe("test_user");
    expect(result.data.mobile).toBe("09123456789");
    expect(result.data.firstName).toBe("علیرضا");
    expect(result.data.password).toBe("Password@123");
  });

  test("lowercases email", () => {
    const result = validate(registerSchema, {
      ...validData,
      email: "TEST@University.AC.IR",
    });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("test@university.ac.ir");
  });

  test("accepts username with underscores", () => {
    const result = validate(registerSchema, {
      ...validData,
      username: "student_ali_123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts Persian firstName with half-space (ZWNJ)", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "علی‌رضا", // contains ZWNJ between علی and رضا
    });
    expect(result.success).toBe(true);
  });

  test("accepts Persian firstName with space", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "علی رضا",
    });
    expect(result.success).toBe(true);
  });

  // ── Missing fields ────────────────────────────────────────

  test.each([
    "username",
    "mobile",
    "email",
    "firstName",
    "lastName",
    "password",
  ])("rejects missing %s", (field) => {
    const data = { ...validData };
    delete data[field];
    const result = validate(registerSchema, data);
    expect(result.success).toBe(false);
  });

  // ── Username validation ───────────────────────────────────

  test("rejects username shorter than 3 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      username: "ab",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 3");
  });

  test("rejects username longer than 30 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      username: "a".repeat(31),
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("not exceed 30");
  });

  test("rejects username with special characters", () => {
    const cases = ["user@name", "user#1", "user name", "user.name"];
    for (const username of cases) {
      const result = validate(registerSchema, { ...validData, username });
      expect(result.success).toBe(false);
    }
  });

  // ── Mobile validation ─────────────────────────────────────

  test("rejects mobile not starting with 09", () => {
    const result = validate(registerSchema, {
      ...validData,
      mobile: "0812345678",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mobile with wrong length", () => {
    const cases = ["091234567", "091234567890", "0912345"];
    for (const mobile of cases) {
      const result = validate(registerSchema, { ...validData, mobile });
      expect(result.success).toBe(false);
    }
  });

  test("rejects mobile with international format", () => {
    const result = validate(registerSchema, {
      ...validData,
      mobile: "+989123456789",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mobile with letters", () => {
    const result = validate(registerSchema, {
      ...validData,
      mobile: "0912345678a",
    });
    expect(result.success).toBe(false);
  });

  // ── Email validation ──────────────────────────────────────

  test("rejects invalid email format", () => {
    const cases = [
      "not-an-email",
      "missing@",
      "@missing.com",
      "spaces @mail.com",
    ];
    for (const email of cases) {
      const result = validate(registerSchema, { ...validData, email });
      expect(result.success).toBe(false);
    }
  });

  test("rejects email longer than 100 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      email: "a".repeat(96) + "@t.ir",
    });
    expect(result.success).toBe(false);
  });

  // ── Name validation (Persian) ─────────────────────────────

  test("rejects Latin firstName", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "John",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("Persian");
  });

  test("rejects Latin lastName", () => {
    const result = validate(registerSchema, {
      ...validData,
      lastName: "Doe",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mixed Persian-Latin firstName", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "علیAli",
    });
    expect(result.success).toBe(false);
  });

  test("rejects firstName shorter than 2 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "ع",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 2");
  });

  test("rejects firstName longer than 50 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "ع".repeat(51),
    });
    expect(result.success).toBe(false);
  });

  test("rejects numbers in firstName", () => {
    const result = validate(registerSchema, {
      ...validData,
      firstName: "علی123",
    });
    expect(result.success).toBe(false);
  });

  // ── Password validation ───────────────────────────────────

  test("rejects password shorter than 6 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "Aa@1",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 6");
  });

  test("rejects password longer than 100 characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "A@1" + "a".repeat(100),
    });
    expect(result.success).toBe(false);
  });

  test("accepts password exactly 6 characters with letter, number, and special char", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "Aa1@bc",
    });
    expect(result.success).toBe(true);
  });

  test("rejects password missing numbers", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "Password@abc",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain(
      "English letters, numbers, and special characters",
    );
  });

  test("rejects password missing special characters", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "Password123",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain(
      "English letters, numbers, and special characters",
    );
  });

  test("rejects password missing English letters", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "123456@#$",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain(
      "English letters, numbers, and special characters",
    );
  });

  test("rejects password containing Persian letters", () => {
    const result = validate(registerSchema, {
      ...validData,
      password: "Password@123علی",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain(
      "cannot contain Persian letters",
    );
  });
});

// ═══════════════════════════════════════════════════════════════
// loginSchema
// ═══════════════════════════════════════════════════════════════

describe("loginSchema", () => {
  test("accepts valid login data", () => {
    const result = validate(loginSchema, {
      identifier: "test_user",
      password: "Password@123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts mobile as identifier", () => {
    const result = validate(loginSchema, {
      identifier: "09123456789",
      password: "Password@123",
    });
    expect(result.success).toBe(true);
  });

  test("trims identifier whitespace", () => {
    const result = validate(loginSchema, {
      identifier: "  test_user  ",
      password: "Password@123",
    });
    expect(result.success).toBe(true);
    expect(result.data.identifier).toBe("test_user");
  });

  test("rejects missing identifier", () => {
    const result = validate(loginSchema, { password: "Password@123" });
    expect(result.success).toBe(false);
  });

  test("rejects identifier shorter than 3 characters", () => {
    const result = validate(loginSchema, {
      identifier: "ab",
      password: "Password@123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects missing password", () => {
    const result = validate(loginSchema, { identifier: "test_user" });
    expect(result.success).toBe(false);
  });

  test("rejects empty password", () => {
    const result = validate(loginSchema, {
      identifier: "test_user",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════
// resetPasswordSchema
// ═══════════════════════════════════════════════════════════════

describe("resetPasswordSchema", () => {
  test("accepts valid reset password data", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "oldPassword",
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(true);
  });

  test("rejects missing currentPassword", () => {
    const result = validate(resetPasswordSchema, {
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects empty currentPassword", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "",
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword shorter than 6 characters", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "oldPassword",
      newPassword: "Aa@1",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword without special character", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "oldPassword",
      newPassword: "NewPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword with Persian characters", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "oldPassword",
      newPassword: "NewPassword@123فارسی",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword longer than 100 characters", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "oldPassword",
      newPassword: "A@1" + "a".repeat(100),
    });
    expect(result.success).toBe(false);
  });

  test("accepts newPassword same as currentPassword", () => {
    const result = validate(resetPasswordSchema, {
      currentPassword: "Password@123",
      newPassword: "Password@123",
    });
    expect(result.success).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// forgotPasswordSchema
// ═══════════════════════════════════════════════════════════════

describe("forgotPasswordSchema", () => {
  test("accepts valid forgot password data", () => {
    const result = validate(forgotPasswordSchema, {
      identifier: "test_user",
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts mobile as identifier", () => {
    const result = validate(forgotPasswordSchema, {
      identifier: "09123456789",
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(true);
  });

  test("rejects missing identifier", () => {
    const result = validate(forgotPasswordSchema, {
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects identifier shorter than 3 characters", () => {
    const result = validate(forgotPasswordSchema, {
      identifier: "ab",
      newPassword: "NewPassword@123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword missing special character", () => {
    const result = validate(forgotPasswordSchema, {
      identifier: "test_user",
      newPassword: "NewPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword with Persian characters", () => {
    const result = validate(forgotPasswordSchema, {
      identifier: "test_user",
      newPassword: "NewPassword@123فارسی",
    });
    expect(result.success).toBe(false);
  });
});
