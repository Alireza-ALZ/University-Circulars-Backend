import { z } from "zod";

// Persian alphabet characters (including standard Persian letters, space, and ZWNJ / half-space)
const PERSIAN_REGEX = /^[؀-ۿ\s‌]+$/;

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must not exceed 30 characters")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain alphanumeric characters and underscores",
    ),
  mobile: z
    .string()
    .trim()
    .regex(
      /^09\d{9}$/,
      "Mobile must be a valid Iranian phone number (e.g. 09123456789)",
    ),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .max(100, "Email must not exceed 100 characters")
    .toLowerCase(),
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must not exceed 50 characters")
    .regex(PERSIAN_REGEX, "First name must only contain Persian characters"),
  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must not exceed 50 characters")
    .regex(PERSIAN_REGEX, "Last name must only contain Persian characters"),
  password: z
    .string()
    .trim()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must not exceed 100 characters"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Username or mobile is required"),
  password: z.string().trim().min(1, "Password is required"),
});

export const resetPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .trim()
    .min(6, "New password must be at least 6 characters")
    .max(100, "New password must not exceed 100 characters"),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3, "Username or mobile is required"),
  newPassword: z
    .string()
    .trim()
    .min(6, "New password must be at least 6 characters")
    .max(100, "New password must not exceed 100 characters"),
});
