import Joi from "joi";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const nameRule = Joi.string().trim().min(2).max(100).messages({
  "string.min": "Category name must be at least 2 characters",
  "string.max": "Category name must not exceed 100 characters",
  "string.empty": "Category name is required",
  "any.required": "Category name is required",
});

const slugRule = Joi.string()
  .trim()
  .lowercase()
  .min(2)
  .max(100)
  .pattern(SLUG_REGEX)
  .messages({
    "string.min": "Category slug must be at least 2 characters",
    "string.max": "Category slug must not exceed 100 characters",
    "string.pattern.base":
      "Category slug must contain lowercase letters, numbers, and hyphens only",
    "string.empty": "Category slug is required",
    "any.required": "Category slug is required",
  });

const descriptionRule = Joi.string().trim().allow("", null).messages({
  "string.base": "Description must be a string",
});

export const categoryIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "Category ID must be a number",
    "number.integer": "Category ID must be an integer",
    "number.positive": "Category ID must be a positive integer",
    "any.required": "Category ID is required",
  }),
});

export const createCategorySchema = Joi.object({
  name: nameRule.required(),
  slug: slugRule.required(),
  description: descriptionRule.optional(),
  isPublic: Joi.boolean().default(false),
});

export const updateCategorySchema = Joi.object({
  name: nameRule.optional(),
  slug: slugRule.optional(),
  description: descriptionRule.optional(),
  isPublic: Joi.boolean().optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided for update",
  });
