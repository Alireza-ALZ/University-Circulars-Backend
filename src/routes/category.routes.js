import { Router } from "express";
import { categoryController } from "../controllers/category.controller.js";
import { PERMISSIONS } from "../constants/permissions.js";
import {
  authenticateToken,
  optionalAuth,
  requireRole,
  requirePermission,
} from "../middlewares/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../middlewares/validate.middleware.js";
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from "../validations/category.validation.js";

const router = Router();

router.get("/", optionalAuth, categoryController.list);

router.post(
  "/",
  authenticateToken,
  requireRole(["ADMIN", "SUPER_ADMIN"]),
  requirePermission(PERMISSIONS.CAN_MANAGE_CATEGORIES),
  validateBody(createCategorySchema),
  categoryController.create,
);

router.put(
  "/:id",
  authenticateToken,
  requireRole(["ADMIN", "SUPER_ADMIN"]),
  requirePermission(PERMISSIONS.CAN_MANAGE_CATEGORIES),
  validateParams(categoryIdParamSchema),
  validateBody(updateCategorySchema),
  categoryController.update,
);

router.delete(
  "/:id",
  authenticateToken,
  requireRole(["ADMIN", "SUPER_ADMIN"]),
  requirePermission(PERMISSIONS.CAN_MANAGE_CATEGORIES),
  validateParams(categoryIdParamSchema),
  categoryController.remove,
);

export default router;
