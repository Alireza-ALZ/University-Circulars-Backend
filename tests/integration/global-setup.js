import dotenv from "dotenv";
import { resolve } from "path";
import { execSync } from "child_process";

export default async function globalSetup() {
  const envPath = resolve(process.cwd(), ".env.test");
  const parsed = dotenv.config({ path: envPath }).parsed || {};

  const databaseUrl = parsed.DATABASE_URL || process.env.DATABASE_URL || "";
  if (!databaseUrl.includes("test")) {
    throw new Error(
      `SAFETY GUARD: refusing to sync schema against a non-test database.\n` +
        `DATABASE_URL="${databaseUrl}"\n` +
        `Check that .env.test exists and points at the test database.`,
    );
  }

  console.log("\n🔧 Synchronizing test database schema...");

  execSync("npx prisma db push --skip-generate", {
    env: {
      ...process.env,
      ...parsed,
      DATABASE_URL: parsed.DATABASE_URL || process.env.DATABASE_URL,
    },
    stdio: "inherit",
    cwd: process.cwd(),
  });

  console.log("✅ Test database ready.\n");
}
