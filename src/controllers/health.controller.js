import { successResponse } from "../utils/response.util.js";
import { checkDatabaseConnection } from "../config/prisma.js";
import { env } from "../config/env.js";

class HealthController {
  getHealth = async (_req, res, next) => {
    try {
      const dbStatus = await checkDatabaseConnection();

      const healthData = {
        status: "UP",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
        database: {
          type: "MySQL",
          connected: dbStatus.isConnected,
          ...(dbStatus.error && { error: dbStatus.error }),
        },
      };

      return successResponse(res, {
        statusCode: 200,
        message: "System is healthy",
        data: healthData,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const healthController = new HealthController();
