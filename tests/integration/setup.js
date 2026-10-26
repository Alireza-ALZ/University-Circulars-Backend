import dotenv from "dotenv";
import { resolve } from "path";
import { jest } from "@jest/globals";

dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

// Integration tests hit a real database; allow up to 30 seconds per test
jest.setTimeout(30_000);
