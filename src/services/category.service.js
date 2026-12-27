import { categoryRepository } from "../repositories/category.repository.js";
import { accessPolicy } from "../policies/access.policy.js";

/**
 * Custom operational error class for category domain errors.
 */
export class CategoryError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

class CategoryService {
  /**
   * List categories visible to the current user (or guest when user is null).
   *
   * @param {Object|null} user
   * @returns {Promise<Object[]>}
   */
  async listCategories(user) {
    const filter = accessPolicy.getCategoryVisibilityFilter(user);
    return categoryRepository.findAll(filter);
  }

  /**
   * Create a new category after verifying name and slug uniqueness.
   *
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async createCategory({ name, slug, description, isPublic }) {
    const existingName = await categoryRepository.findByName(name);
    if (existingName) {
      throw new CategoryError(
        "Category name is already taken",
        409,
        "CATEGORY_NAME_TAKEN",
      );
    }

    const existingSlug = await categoryRepository.findBySlug(slug);
    if (existingSlug) {
      throw new CategoryError(
        "Category slug is already taken",
        409,
        "CATEGORY_SLUG_TAKEN",
      );
    }

    return categoryRepository.create({
      name,
      slug,
      description,
      isPublic,
    });
  }

  /**
   * Update an existing category by ID.
   *
   * @param {number} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async updateCategory(id, data) {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new CategoryError("Category not found", 404, "CATEGORY_NOT_FOUND");
    }

    if (data.name !== undefined || data.slug !== undefined) {
      const conflicting = await categoryRepository.findConflicting({
        name: data.name,
        slug: data.slug,
        excludeId: id,
      });

      if (conflicting) {
        if (data.name !== undefined && conflicting.name === data.name) {
          throw new CategoryError(
            "Category name is already taken",
            409,
            "CATEGORY_NAME_TAKEN",
          );
        }
        if (data.slug !== undefined && conflicting.slug === data.slug) {
          throw new CategoryError(
            "Category slug is already taken",
            409,
            "CATEGORY_SLUG_TAKEN",
          );
        }
      }
    }

    return categoryRepository.update(id, data);
  }

  /**
   * Delete a category by ID if it has no attached circulars.
   *
   * @param {number} id
   * @returns {Promise<void>}
   */
  async deleteCategory(id) {
    const existing = await categoryRepository.findById(id);
    if (!existing) {
      throw new CategoryError("Category not found", 404, "CATEGORY_NOT_FOUND");
    }

    if (existing.circularCount > 0) {
      throw new CategoryError(
        "Cannot delete category with attached circulars",
        409,
        "CATEGORY_HAS_CIRCULARS",
      );
    }

    await categoryRepository.delete(id);
  }
}

export const categoryService = new CategoryService();
