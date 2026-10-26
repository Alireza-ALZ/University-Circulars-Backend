import jwt from "jsonwebtoken";
import { generateToken, verifyToken } from "../../../src/utils/token.util.js";

const testPayload = {
  id: 1,
  username: "test_user",
  mobile: "09123456789",
  email: "test@university.ac.ir",
  role: "USER",
};

describe("generateToken", () => {
  test("returns a string in JWT format (3 dot-separated parts)", () => {
    const token = generateToken(testPayload);
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  test("encodes payload correctly", () => {
    const token = generateToken(testPayload);
    const decoded = jwt.decode(token);
    expect(decoded.id).toBe(testPayload.id);
    expect(decoded.username).toBe(testPayload.username);
    expect(decoded.mobile).toBe(testPayload.mobile);
    expect(decoded.email).toBe(testPayload.email);
    expect(decoded.role).toBe(testPayload.role);
  });

  test("sets default expiration from env", () => {
    const token = generateToken(testPayload);
    const decoded = jwt.decode(token);
    expect(decoded.exp).toBeDefined();
    expect(decoded.iat).toBeDefined();
    expect(decoded.exp).toBeGreaterThan(decoded.iat);
  });

  test("uses custom expiry when provided", () => {
    const token = generateToken(testPayload, "10m");
    const decoded = jwt.decode(token);
    // 10 minutes = 600 seconds
    expect(decoded.exp - decoded.iat).toBe(600);
  });
});

describe("verifyToken", () => {
  test("correctly decodes a valid token", () => {
    const token = generateToken(testPayload);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(testPayload.id);
    expect(decoded.username).toBe(testPayload.username);
    expect(decoded.role).toBe(testPayload.role);
  });

  test("throws for expired token", async () => {
    const token = generateToken(testPayload, "1ms");
    // Wait for token to expire
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(() => verifyToken(token)).toThrow();
  });

  test("throws for tampered token", () => {
    const token = generateToken(testPayload);
    // Modify a character in the payload section
    const parts = token.split(".");
    parts[1] = parts[1].slice(0, -1) + (parts[1].slice(-1) === "A" ? "B" : "A");
    const tamperedToken = parts.join(".");
    expect(() => verifyToken(tamperedToken)).toThrow();
  });

  test("throws for token signed with different secret", () => {
    const token = jwt.sign(testPayload, "completely-different-secret-key!", {
      expiresIn: "1h",
    });
    expect(() => verifyToken(token)).toThrow();
  });

  test("throws for malformed/garbage string", () => {
    expect(() => verifyToken("not-a-jwt-token")).toThrow();
    expect(() => verifyToken("")).toThrow();
    expect(() => verifyToken("abc.def.ghi")).toThrow();
  });
});
