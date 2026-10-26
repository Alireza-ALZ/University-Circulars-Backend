import { hashPassword, comparePassword } from "../../../src/utils/hash.util.js";

describe("hashPassword", () => {
  test("returns a string different from the input", async () => {
    const hash = await hashPassword("password123");
    expect(typeof hash).toBe("string");
    expect(hash).not.toBe("password123");
  });

  test("returns a bcrypt-format hash", async () => {
    const hash = await hashPassword("password123");
    // bcryptjs produces $2a$ or $2b$ prefixed hashes
    expect(hash).toMatch(/^\$2[ab]\$\d{2}\$/);
  });

  test("produces different hashes for the same input (salted)", async () => {
    const hash1 = await hashPassword("password123");
    const hash2 = await hashPassword("password123");
    expect(hash1).not.toBe(hash2);
  });

  test("hash length is 60 characters (bcrypt standard)", async () => {
    const hash = await hashPassword("password123");
    expect(hash.length).toBe(60);
  });
});

describe("comparePassword", () => {
  test("returns true for correct password", async () => {
    const hash = await hashPassword("password123");
    const result = await comparePassword("password123", hash);
    expect(result).toBe(true);
  });

  test("returns false for wrong password", async () => {
    const hash = await hashPassword("password123");
    const result = await comparePassword("wrongpassword", hash);
    expect(result).toBe(false);
  });

  test("returns false for empty string vs hash", async () => {
    const hash = await hashPassword("password123");
    const result = await comparePassword("", hash);
    expect(result).toBe(false);
  });

  test("handles unicode passwords correctly", async () => {
    const hash = await hashPassword("رمزعبور۱۲۳");
    const result = await comparePassword("رمزعبور۱۲۳", hash);
    expect(result).toBe(true);
  });
});
