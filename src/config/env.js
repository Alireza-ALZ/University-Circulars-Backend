import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  // MySQL connection parameters
  DATABASE_URL: z.string().optional(),
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().default("root"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().default("circular_db"),

  // Security
  JWT_SECRET: z.string().min(16).default("super-secret-jwt-key-min-32-chars"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z.string().default("*"),

  // Uploads
  UPLOAD_DIR: z.string().default("./uploads/circulars"),
  MAX_FILE_SIZE_MB: z.coerce.number().default(25),

  // Super Admin initial seeding
  SUPER_ADMIN_INITIAL_USERNAME: z.string().default("superadmin"),
  SUPER_ADMIN_INITIAL_MOBILE: z.string().default("09120000000"),
  SUPER_ADMIN_INITIAL_EMAIL: z.string().default("superadmin@university.ac.ir"),
  SUPER_ADMIN_INITIAL_PASSWORD: z.string().default("Admin@123456"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    JSON.stringify(parsed.error.format(), null, 2),
  );
  process.exit(1);
}

const parsedData = parsed.data;

if (!parsedData.DATABASE_URL) {
  const auth = parsedData.DB_PASSWORD ? `${parsedData.DB_USER}:${parsedData.DB_PASSWORD}` : parsedData.DB_USER;
  parsedData.DATABASE_URL = `mysql://${auth}@${parsedData.DB_HOST}:${parsedData.DB_PORT}/${parsedData.DB_NAME}`;
}

export const env = parsedData;
