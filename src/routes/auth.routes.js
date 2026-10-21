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

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User registration, login, password recovery, and identity verification
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Create a new user account with username, mobile, email, Persian firstName, Persian lastName, and password. Returns a JWT token and user profile.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - mobile
 *               - email
 *               - firstName
 *               - lastName
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 example: student_ali
 *                 description: Alphanumeric username (3-30 characters)
 *               mobile:
 *                 type: string
 *                 example: "09123456789"
 *                 description: 11-digit Iranian mobile number starting with 09
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "alireza@university.ac.ir"
 *                 description: Valid unique email address
 *               firstName:
 *                 type: string
 *                 example: "علیرضا"
 *                 description: First name in Persian characters only
 *               lastName:
 *                 type: string
 *                 example: "علیزاده"
 *                 description: Last name in Persian characters only
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "password123"
 *                 description: Password (minimum 6 characters)
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         token:
 *                           type: string
 *                           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                         user:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: integer
 *                               example: 1
 *                             username:
 *                               type: string
 *                               example: student_ali
 *                             mobile:
 *                               type: string
 *                               example: "09123456789"
 *                             email:
 *                               type: string
 *                               example: "alireza@university.ac.ir"
 *                             firstName:
 *                               type: string
 *                               example: "علیرضا"
 *                             lastName:
 *                               type: string
 *                               example: "علیزاده"
 *                             role:
 *                               type: string
 *                               example: USER
 *                             isActive:
 *                               type: boolean
 *                               example: true
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       409:
 *         description: Username, mobile, or email already registered
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post("/register", validateBody(registerSchema), authController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: User login
 *     description: Authenticate using username OR mobile number along with password.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - identifier
 *               - password
 *             properties:
 *               identifier:
 *                 type: string
 *                 example: "student_ali"
 *                 description: Either the username or the mobile number (e.g. "student_ali" or "09123456789")
 *               password:
 *                 type: string
 *                 format: password
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: Successfully authenticated
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         token:
 *                           type: string
 *                         user:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: integer
 *                             username:
 *                               type: string
 *                             mobile:
 *                               type: string
 *                             role:
 *                               type: string
 *                             isActive:
 *                               type: boolean
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post("/login", validateBody(loginSchema), authController.login);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password (Authenticated)
 *     description: Change the password for the currently logged in user by verifying the current password.
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 example: "password123"
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: "newSecretPassword456"
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Incorrect current password or validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Unauthorized / Missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post(
  "/reset-password",
  authenticateToken,
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Forgot password recovery (Public)
 *     description: Reset password using username OR mobile identifier without logging in.
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - identifier
 *               - newPassword
 *             properties:
 *               identifier:
 *                 type: string
 *                 example: "09123456789"
 *                 description: Username or mobile number
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: "brandNewPassword789"
 *     responses:
 *       200:
 *         description: Password updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user profile
 *     description: Returns the user object attached to the provided JWT Bearer token.
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                         username:
 *                           type: string
 *                         mobile:
 *                           type: string
 *                         email:
 *                           type: string
 *                         firstName:
 *                           type: string
 *                         lastName:
 *                           type: string
 *                         role:
 *                           type: string
 *                         isActive:
 *                           type: boolean
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get("/me", authenticateToken, authController.getMe);

export default router;
