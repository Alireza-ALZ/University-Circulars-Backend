import Joi from "joi";

// Persian alphabet characters (including standard Persian letters, space, and ZWNJ / half-space)
const PERSIAN_REGEX = /^[؀-ۿ\s‌]+$/;

// Password must contain English letters, numbers, and special characters, and cannot contain Persian letters
const PASSWORD_REGEX =
  /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`])[a-zA-Z0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]{6,100}$/;

const passwordRule = Joi.string()
  .min(6)
  .max(100)
  .pattern(PASSWORD_REGEX)
  .required()
  .messages({
    "string.min": "Password must be at least 6 characters",
    "string.max": "Password must not exceed 100 characters",
    "string.pattern.base":
      "Password must contain English letters, numbers, and special characters, and cannot contain Persian letters",
    "any.required": "Password is required",
    "string.empty": "Password is required",
  });

export const registerSchema = Joi.object({
  username: Joi.string()
    .trim()
    .min(3)
    .max(30)
    .pattern(/^[a-zA-Z0-9_]+$/)
    .required()
    .messages({
      "string.min": "Username must be at least 3 characters",
      "string.max": "Username must not exceed 30 characters",
      "string.pattern.base":
        "Username can only contain alphanumeric characters and underscores",
      "any.required": "Username is required",
      "string.empty": "Username is required",
    }),
  mobile: Joi.string()
    .trim()
    .pattern(/^09\d{9}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Mobile must be a valid Iranian phone number (e.g. 09123456789)",
      "any.required": "Mobile is required",
      "string.empty": "Mobile is required",
    }),
  email: Joi.string().trim().email().max(100).lowercase().required().messages({
    "string.email": "Invalid email address",
    "string.max": "Email must not exceed 100 characters",
    "any.required": "Email is required",
    "string.empty": "Email is required",
  }),
  firstName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(PERSIAN_REGEX)
    .required()
    .messages({
      "string.min": "First name must be at least 2 characters",
      "string.max": "First name must not exceed 50 characters",
      "string.pattern.base": "First name must only contain Persian characters",
      "any.required": "First name is required",
      "string.empty": "First name is required",
    }),
  lastName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(PERSIAN_REGEX)
    .required()
    .messages({
      "string.min": "Last name must be at least 2 characters",
      "string.max": "Last name must not exceed 50 characters",
      "string.pattern.base": "Last name must only contain Persian characters",
      "any.required": "Last name is required",
      "string.empty": "Last name is required",
    }),
  password: passwordRule,
});

export const loginSchema = Joi.object({
  identifier: Joi.string().trim().min(3).required().messages({
    "string.min": "Username or mobile is required",
    "any.required": "Username or mobile is required",
    "string.empty": "Username or mobile is required",
  }),
  password: Joi.string().trim().min(1).required().messages({
    "string.min": "Password is required",
    "string.empty": "Password is required",
    "any.required": "Password is required",
  }),
});

export const resetPasswordSchema = Joi.object({
  currentPassword: Joi.string().min(1).required().messages({
    "string.empty": "Current password is required",
    "any.required": "Current password is required",
  }),
  newPassword: passwordRule.messages({
    "string.min": "New password must be at least 6 characters",
    "string.max": "New password must not exceed 100 characters",
    "string.pattern.base":
      "Password must contain English letters, numbers, and special characters, and cannot contain Persian letters",
    "any.required": "New password is required",
    "string.empty": "New password is required",
  }),
});

export const forgotPasswordSchema = Joi.object({
  identifier: Joi.string().trim().min(3).required().messages({
    "string.min": "Username or mobile is required",
    "any.required": "Username or mobile is required",
    "string.empty": "Username or mobile is required",
  }),
  newPassword: passwordRule.messages({
    "string.min": "New password must be at least 6 characters",
    "string.max": "New password must not exceed 100 characters",
    "string.pattern.base":
      "Password must contain English letters, numbers, and special characters, and cannot contain Persian letters",
    "any.required": "New password is required",
    "string.empty": "New password is required",
  }),
});
