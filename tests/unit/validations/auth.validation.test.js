import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  forgotPasswordSchema,
} from "../../../src/validations/auth.validation.js";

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
    password: "password123",
  };

  // ── Happy path ────────────────────────────────────────────

  test("accepts valid registration data", () => {
    const result = registerSchema.safeParse(validData);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      username: "test_user",
      mobile: "09123456789",
      firstName: "علیرضا",
      lastName: "علیزاده",
    });
  });

  test("trims whitespace from all string fields", () => {
    const result = registerSchema.safeParse({
      ...validData,
      username: "  test_user  ",
      mobile: " 09123456789 ",
      email: "  Test@University.ac.ir  ",
      firstName: "  علیرضا  ",
      password: "  password123  ",
    });
    expect(result.success).toBe(true);
    expect(result.data.username).toBe("test_user");
    expect(result.data.mobile).toBe("09123456789");
    expect(result.data.firstName).toBe("علیرضا");
    expect(result.data.password).toBe("password123");
  });

  test("lowercases email", () => {
    const result = registerSchema.safeParse({
      ...validData,
      email: "TEST@University.AC.IR",
    });
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("test@university.ac.ir");
  });

  test("accepts username with underscores", () => {
    const result = registerSchema.safeParse({
      ...validData,
      username: "student_ali_123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts Persian firstName with half-space (ZWNJ)", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "علی‌رضا", // contains ZWNJ between علی and رضا
    });
    expect(result.success).toBe(true);
  });

  test("accepts Persian firstName with space", () => {
    const result = registerSchema.safeParse({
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
    const result = registerSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  // ── Username validation ───────────────────────────────────

  test("rejects username shorter than 3 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      username: "ab",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 3");
  });

  test("rejects username longer than 30 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      username: "a".repeat(31),
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("not exceed 30");
  });

  test("rejects username with special characters", () => {
    const cases = ["user@name", "user#1", "user name", "user.name"];
    for (const username of cases) {
      const result = registerSchema.safeParse({ ...validData, username });
      expect(result.success).toBe(false);
    }
  });

  // ── Mobile validation ─────────────────────────────────────

  test("rejects mobile not starting with 09", () => {
    const result = registerSchema.safeParse({
      ...validData,
      mobile: "0812345678",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mobile with wrong length", () => {
    const cases = ["091234567", "091234567890", "0912345"];
    for (const mobile of cases) {
      const result = registerSchema.safeParse({ ...validData, mobile });
      expect(result.success).toBe(false);
    }
  });

  test("rejects mobile with international format", () => {
    const result = registerSchema.safeParse({
      ...validData,
      mobile: "+989123456789",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mobile with letters", () => {
    const result = registerSchema.safeParse({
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
      const result = registerSchema.safeParse({ ...validData, email });
      expect(result.success).toBe(false);
    }
  });

  test("rejects email longer than 100 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      email: "a".repeat(96) + "@t.ir",
    });
    expect(result.success).toBe(false);
  });

  // ── Name validation (Persian) ─────────────────────────────

  test("rejects Latin firstName", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "John",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("Persian");
  });

  test("rejects Latin lastName", () => {
    const result = registerSchema.safeParse({
      ...validData,
      lastName: "Doe",
    });
    expect(result.success).toBe(false);
  });

  test("rejects mixed Persian-Latin firstName", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "علیAli",
    });
    expect(result.success).toBe(false);
  });

  test("rejects firstName shorter than 2 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "ع",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 2");
  });

  test("rejects firstName longer than 50 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "ع".repeat(51),
    });
    expect(result.success).toBe(false);
  });

  test("rejects numbers in firstName", () => {
    const result = registerSchema.safeParse({
      ...validData,
      firstName: "علی123",
    });
    expect(result.success).toBe(false);
  });

  // ── Password validation ───────────────────────────────────

  test("rejects password shorter than 6 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      password: "12345",
    });
    expect(result.success).toBe(false);
    expect(result.error.errors[0].message).toContain("at least 6");
  });

  test("rejects password longer than 100 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      password: "a".repeat(101),
    });
    expect(result.success).toBe(false);
  });

  test("accepts password exactly 6 characters", () => {
    const result = registerSchema.safeParse({
      ...validData,
      password: "123456",
    });
    expect(result.success).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// loginSchema
// ═══════════════════════════════════════════════════════════════

describe("loginSchema", () => {
  test("accepts valid login data", () => {
    const result = loginSchema.safeParse({
      identifier: "test_user",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts mobile as identifier", () => {
    const result = loginSchema.safeParse({
      identifier: "09123456789",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  test("trims identifier whitespace", () => {
    const result = loginSchema.safeParse({
      identifier: "  test_user  ",
      password: "password123",
    });
    expect(result.success).toBe(true);
    expect(result.data.identifier).toBe("test_user");
  });

  test("rejects missing identifier", () => {
    const result = loginSchema.safeParse({ password: "password123" });
    expect(result.success).toBe(false);
  });

  test("rejects identifier shorter than 3 characters", () => {
    const result = loginSchema.safeParse({
      identifier: "ab",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects missing password", () => {
    const result = loginSchema.safeParse({ identifier: "test_user" });
    expect(result.success).toBe(false);
  });

  test("rejects empty password", () => {
    const result = loginSchema.safeParse({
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
    const result = resetPasswordSchema.safeParse({
      currentPassword: "oldPassword",
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(true);
  });

  test("rejects missing currentPassword", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects empty currentPassword", () => {
    const result = resetPasswordSchema.safeParse({
      currentPassword: "",
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword shorter than 6 characters", () => {
    const result = resetPasswordSchema.safeParse({
      currentPassword: "oldPassword",
      newPassword: "12345",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword longer than 100 characters", () => {
    const result = resetPasswordSchema.safeParse({
      currentPassword: "oldPassword",
      newPassword: "a".repeat(101),
    });
    expect(result.success).toBe(false);
  });

  test("accepts newPassword same as currentPassword", () => {
    const result = resetPasswordSchema.safeParse({
      currentPassword: "samePassword",
      newPassword: "samePassword",
    });
    expect(result.success).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// forgotPasswordSchema
// ═══════════════════════════════════════════════════════════════

describe("forgotPasswordSchema", () => {
  test("accepts valid forgot password data", () => {
    const result = forgotPasswordSchema.safeParse({
      identifier: "test_user",
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(true);
  });

  test("accepts mobile as identifier", () => {
    const result = forgotPasswordSchema.safeParse({
      identifier: "09123456789",
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(true);
  });

  test("rejects missing identifier", () => {
    const result = forgotPasswordSchema.safeParse({
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects identifier shorter than 3 characters", () => {
    const result = forgotPasswordSchema.safeParse({
      identifier: "ab",
      newPassword: "newPassword123",
    });
    expect(result.success).toBe(false);
  });

  test("rejects missing newPassword", () => {
    const result = forgotPasswordSchema.safeParse({
      identifier: "test_user",
    });
    expect(result.success).toBe(false);
  });

  test("rejects newPassword shorter than 6 characters", () => {
    const result = forgotPasswordSchema.safeParse({
      identifier: "test_user",
      newPassword: "12345",
    });
    expect(result.success).toBe(false);
  });
});
