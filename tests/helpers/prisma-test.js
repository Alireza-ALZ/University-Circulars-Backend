import dotenv from "dotenv";
import { resolve } from "path";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: resolve(process.cwd(), ".env.test") });

export const prismaTest = new PrismaClient({
  datasources: {
    db: { url: process.env.DATABASE_URL },
  },
  log: ["error"],
});
