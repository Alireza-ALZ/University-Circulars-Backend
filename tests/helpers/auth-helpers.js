import request from "supertest";
import { validUser } from "./fixtures.js";

/**
 * Validate that a response body conforms to the unified response envelope.
 *
 * @param {Object} body - Response body
 * @param {Object} expected - Expected values
 * @param {boolean} expected.success
 * @param {number} expected.statusCode
 */
export const expectEnvelope = (body, { success, statusCode }) => {
  expect(body).toHaveProperty("success", success);
  expect(body).toHaveProperty("statusCode", statusCode);
  expect(body).toHaveProperty("message");
  expect(body).toHaveProperty("data");
  expect(body).toHaveProperty("error");

  if (success) {
    expect(body.error).toBeNull();
  } else {
    expect(body.error).toBeDefined();
    expect(body.error).toHaveProperty("code");
  }
};

export const registerUser = async (app, userData = validUser) => {
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send(userData)
    .expect(201);

  return res.body;
};

export const getAuthToken = async (app, userData = validUser) => {
  const body = await registerUser(app, userData);
  return body.data.token;
};

export const authHeader = (token) => ({
  Authorization: `Bearer ${token}`,
});
