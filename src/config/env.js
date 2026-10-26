import dotenv from "dotenv";
import Joi from "joi";

dotenv.config();

const envSchema = Joi.object({
  PORT: Joi.number().default(5000),
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),

  // MySQL connection parameters
  DATABASE_URL: Joi.string().optional().allow(""),
  DB_HOST: Joi.string().default("localhost"),
  DB_PORT: Joi.number().default(3306),
  DB_USER: Joi.string().default("root"),
  DB_PASSWORD: Joi.string().default("").allow(""),
  DB_NAME: Joi.string().default("circular_db"),

  // Security
  JWT_SECRET: Joi.string().min(16).default("super-secret-jwt-key-min-32-chars"),
  JWT_EXPIRES_IN: Joi.string().default("7d"),
  CORS_ORIGIN: Joi.string().default("*"),

  // Uploads
  UPLOAD_DIR: Joi.string().default("./uploads/circulars"),
  MAX_FILE_SIZE_MB: Joi.number().default(25),

  // Super Admin initial seeding (STRICTLY REQUIRED: no defaults, not empty)
  SUPER_ADMIN_INITIAL_USERNAME: Joi.string()
    .trim()
    .min(3)
    .max(50)
    .required()
    .messages({
      "any.required": "SUPER_ADMIN_INITIAL_USERNAME is required",
      "string.empty": "SUPER_ADMIN_INITIAL_USERNAME cannot be empty",
    }),
  SUPER_ADMIN_INITIAL_MOBILE: Joi.string()
    .trim()
    .pattern(/^09\d{9}$/)
    .required()
    .messages({
      "any.required": "SUPER_ADMIN_INITIAL_MOBILE is required",
      "string.empty": "SUPER_ADMIN_INITIAL_MOBILE cannot be empty",
      "string.pattern.base":
        "SUPER_ADMIN_INITIAL_MOBILE must be a valid Iranian phone number (e.g. 09120000000)",
    }),
  SUPER_ADMIN_INITIAL_EMAIL: Joi.string().trim().email().required().messages({
    "any.required": "SUPER_ADMIN_INITIAL_EMAIL is required",
    "string.empty": "SUPER_ADMIN_INITIAL_EMAIL cannot be empty",
    "string.email": "SUPER_ADMIN_INITIAL_EMAIL must be a valid email",
  }),
  SUPER_ADMIN_INITIAL_PASSWORD: Joi.string().min(6).required().messages({
    "any.required": "SUPER_ADMIN_INITIAL_PASSWORD is required",
    "string.empty": "SUPER_ADMIN_INITIAL_PASSWORD cannot be empty",
    "string.min": "SUPER_ADMIN_INITIAL_PASSWORD must be at least 6 characters",
  }),
}).unknown(true);

const { error, value: parsedData } = envSchema.validate(process.env, {
  abortEarly: false,
  stripUnknown: false,
});

if (error) {
  console.error(
    "Invalid environment variables:\n" +
      error.details.map((d) => `  - ${d.message}`).join("\n"),
  );
  process.exit(1);
}

if (!parsedData.DATABASE_URL) {
  const auth = parsedData.DB_PASSWORD
    ? `${parsedData.DB_USER}:${parsedData.DB_PASSWORD}`
    : parsedData.DB_USER;
  parsedData.DATABASE_URL = `mysql://${auth}@${parsedData.DB_HOST}:${parsedData.DB_PORT}/${parsedData.DB_NAME}`;
}

export const env = parsedData;
