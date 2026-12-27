/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Circular category management and visibility-scoped listing
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Category:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         name:
 *           type: string
 *           example: "Academic Affairs"
 *         slug:
 *           type: string
 *           example: "academic-affairs"
 *         description:
 *           type: string
 *           nullable: true
 *           example: "Official circulars from the Academic Affairs Office"
 *         isPublic:
 *           type: boolean
 *           example: true
 *         circularCount:
 *           type: integer
 *           example: 12
 *         createdAt:
 *           type: string
 *           format: date-time
 *           example: "2026-10-28T12:00:00.000Z"
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           example: "2026-10-28T12:00:00.000Z"
 */

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: List categories scoped by caller visibility
 *     description: >
 *       Returns categories ordered alphabetically by name.
 *       Unauthenticated guests and `role: null` users only receive `isPublic: true` categories.
 *       `USER` accounts receive `isPublic: true` plus subgroup-authorized categories (or all categories if an assigned active subgroup has `canViewAllCategories: true`).
 *       `ADMIN` and `SUPER_ADMIN` accounts receive all categories.
 *     tags: [Categories]
 *     security:
 *       - {}
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Category'
 *       401:
 *         description: Invalid or expired authorization token (when a Bearer token is provided)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: User account has been deactivated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *   post:
 *     summary: Create a new category
 *     description: Requires `ADMIN` with `CAN_MANAGE_CATEGORIES` permission, or `SUPER_ADMIN`.
 *     tags: [Categories]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 example: "Academic Affairs"
 *               slug:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$"
 *                 example: "academic-affairs"
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: "Official circulars from the Academic Affairs Office"
 *               isPublic:
 *                 type: boolean
 *                 default: false
 *                 example: true
 *     responses:
 *       201:
 *         description: Category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Category'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Unauthorized / Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: Forbidden (`ROLE_PENDING_ASSIGNMENT`, insufficient role, or `INSUFFICIENT_PERMISSION`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       409:
 *         description: Category name or slug already taken (`CATEGORY_NAME_TAKEN` or `CATEGORY_SLUG_TAKEN`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */

/**
 * @swagger
 * /categories/{id}:
 *   put:
 *     summary: Update an existing category
 *     description: Requires `ADMIN` with `CAN_MANAGE_CATEGORIES` permission, or `SUPER_ADMIN`.
 *     tags: [Categories]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 example: "Research Affairs"
 *               slug:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$"
 *                 example: "research-affairs"
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: "Updated description"
 *               isPublic:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: Category updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Category'
 *       400:
 *         description: Validation error (invalid ID param or body)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Unauthorized / Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: Forbidden (`ROLE_PENDING_ASSIGNMENT`, insufficient role, or `INSUFFICIENT_PERMISSION`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Category not found (`CATEGORY_NOT_FOUND`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       409:
 *         description: Category name or slug already taken (`CATEGORY_NAME_TAKEN` or `CATEGORY_SLUG_TAKEN`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *   delete:
 *     summary: Delete a category
 *     description: >
 *       Deletes a category by ID. Rejects with `409 CATEGORY_HAS_CIRCULARS` if any circulars are attached to the category.
 *       Requires `ADMIN` with `CAN_MANAGE_CATEGORIES` permission, or `SUPER_ADMIN`.
 *     tags: [Categories]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Validation error (invalid ID param)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       401:
 *         description: Unauthorized / Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: Forbidden (`ROLE_PENDING_ASSIGNMENT`, insufficient role, or `INSUFFICIENT_PERMISSION`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Category not found (`CATEGORY_NOT_FOUND`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       409:
 *         description: Cannot delete category with attached circulars (`CATEGORY_HAS_CIRCULARS`)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
