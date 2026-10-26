import request from "supertest";
import dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

const { default: app } = await import("../../src/app.js");

import { expectEnvelope } from "../helpers/auth-helpers.js";

describe("GET /api/v1/health", () => {
  test("returns 200 UP with connected database and envelope structure", async () => {
    const res = await request(app).get("/api/v1/health").expect(200);

    expectEnvelope(res.body, { success: true, statusCode: 200 });
    expect(res.body.message).toBe("System is healthy");

    const { data } = res.body;
    expect(data.status).toBe("UP");
    expect(data.environment).toBe("test");
    expect(data.database.type).toBe("MySQL");
    expect(data.database.connected).toBe(true);
    expect(Number.isInteger(data.uptimeSeconds)).toBe(true);
    expect(typeof data.timestamp).toBe("string");
    expect(new Date(data.timestamp).toString()).not.toBe("Invalid Date");
  });

  test("is publicly accessible without authentication", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .unset("Authorization")
      .expect(200);

    expect(res.body.data.status).toBe("UP");
  });
});
