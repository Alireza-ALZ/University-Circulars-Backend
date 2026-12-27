import {
  categoryService,
  CategoryError,
} from "../services/category.service.js";
import { successResponse, errorResponse } from "../utils/response.util.js";

export class CategoryController {
  constructor(service = categoryService) {
    this.categoryService = service;
  }

  list = async (req, res, next) => {
    try {
      const categories = await this.categoryService.listCategories(
        req.user ?? null,
      );

      return successResponse(res, {
        statusCode: 200,
        message: "Categories retrieved successfully",
        data: categories,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  create = async (req, res, next) => {
    try {
      const category = await this.categoryService.createCategory(req.body);

      return successResponse(res, {
        statusCode: 201,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  update = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const category = await this.categoryService.updateCategory(id, req.body);

      return successResponse(res, {
        statusCode: 200,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  remove = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      await this.categoryService.deleteCategory(id);

      return successResponse(res, {
        statusCode: 200,
        message: "Category deleted successfully",
      });
    } catch (error) {
      return this.#handleError(res, error, next);
    }
  };

  #handleError(res, error, next) {
    if (error instanceof CategoryError) {
      return errorResponse(res, {
        statusCode: error.statusCode,
        message: error.message,
        errorCode: error.errorCode,
      });
    }
    return next(error);
  }
}

export const categoryController = new CategoryController();
