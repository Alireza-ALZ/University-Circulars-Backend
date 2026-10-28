import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
  forgotPasswordSchema,
} from "../validations/auth.validation.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", validateBody(registerSchema), authController.register);
router.post("/login", validateBody(loginSchema), authController.login);
router.post(
  "/reset-password",
  authenticateToken,
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);
router.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);
router.get("/me", authenticateToken, authController.getMe);

export default router;
