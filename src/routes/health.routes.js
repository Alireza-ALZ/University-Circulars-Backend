import { Router } from "express";
import { healthController } from "../controllers/health.controller.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: System
 *   description: System health and diagnostic endpoints
 */

/**
 * @swagger
 * /health:
 *   get:
 *     summary: System health check
 *     description: Returns uptime, environment status, and MySQL database connection health.
 *     tags: [System]
 *     responses:
 *       200:
 *         description: System health status retrieved successfully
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
 *                         status:
 *                           type: string
 *                           example: UP
 *                         uptimeSeconds:
 *                           type: integer
 *                           example: 120
 *                         timestamp:
 *                           type: string
 *                           format: date-time
 *                           example: "2026-10-18T10:00:00.000Z"
 *                         environment:
 *                           type: string
 *                           example: development
 *                         database:
 *                           type: object
 *                           properties:
 *                             type:
 *                               type: string
 *                               example: MySQL
 *                             connected:
 *                               type: boolean
 *                               example: true
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get("/health", healthController.getHealth);

export default router;
