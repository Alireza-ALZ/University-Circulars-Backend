/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User registration, login, password recovery, and identity verification
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     UserSubgroupSummary:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         name:
 *           type: string
 *           example: "Computer Engineering"
 *         slug:
 *           type: string
 *           example: "computer-engineering"
 *         canViewAllCategories:
 *           type: boolean
 *           example: false
 *         isActive:
 *           type: boolean
 *           example: true
 *     UserProfile:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         username:
 *           type: string
 *           example: student_ali
 *         mobile:
 *           type: string
 *           example: "09123456789"
 *         email:
 *           type: string
 *           example: "alireza@university.ac.ir"
 *         firstName:
 *           type: string
 *           example: "علیرضا"
 *         lastName:
 *           type: string
 *           example: "علیزاده"
 *         role:
 *           type: string
 *           nullable: true
 *           enum:
 *             - USER
 *             - ADMIN
 *             - SUPER_ADMIN
 *           example: null
 *           description: Assigned role (`USER`, `ADMIN`, `SUPER_ADMIN`), or `null` while pending admin assignment
 *         isActive:
 *           type: boolean
 *           example: true
 *         subgroups:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/UserSubgroupSummary'
 *           example: []
 *           description: Active subgroups assigned to the user (`[]` on registration)
 *         permissions:
 *           type: object
 *           nullable: true
 *           example: null
 *           description: Granular admin permissions object (`null` for non-admin or pending accounts)
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: >
 *       Create a new user account with username, mobile, email, Persian firstName, Persian lastName, and password.
 *       Newly registered accounts start with `role: null` and `subgroups: []` (pending admin assignment).
 *       Pending `role: null` users can log in and call `GET /auth/me`, while protected routes return `403 ROLE_PENDING_ASSIGNMENT` until a role is assigned.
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
 *                 example: "Password@123"
 *                 description: Password must be 6-100 characters, containing English letters, numbers, and special characters (no Persian letters)
 *     responses:
 *       201:
 *         description: "User registered successfully with `role: null` and `subgroups: []`"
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
 *                           $ref: '#/components/schemas/UserProfile'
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

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: User login
 *     description: >
 *       Authenticate using username OR mobile number along with password.
 *       Pending users with `role: null` can log in and call `GET /auth/me`, while protected routes return `403 ROLE_PENDING_ASSIGNMENT` until an admin assigns a role.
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
 *                 example: "Password@123"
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
 *                           $ref: '#/components/schemas/UserProfile'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */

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
 *                 example: "Password@123"
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: "NewSecret@123"
 *                 description: New password must be 6-100 characters with English letters, numbers, and special characters (no Persian letters)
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
 *                 example: "BrandNew@123"
 *                 description: New password must be 6-100 characters with English letters, numbers, and special characters (no Persian letters)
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

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user profile
 *     description: >
 *       Returns the user profile attached to the provided JWT Bearer token, including `role` (`null` if pending assignment), active `subgroups`, and `permissions`.
 *       Pending `role: null` users can call this endpoint, while protected routes requiring an assigned role return `403 ROLE_PENDING_ASSIGNMENT`.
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
 *                       $ref: '#/components/schemas/UserProfile'
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
