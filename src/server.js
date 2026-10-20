import app from "./app.js";
import { env } from "./config/env.js";
import { checkDatabaseConnection } from "./config/prisma.js";
import { authService } from "./services/auth.service.js";

const startServer = async () => {
  const dbStatus = await checkDatabaseConnection();
  if (dbStatus.isConnected) {
    console.log("Successfully connected to MySQL database via Prisma.");
    try {
      await authService.seedInitialSuperAdmin();
    } catch (seedErr) {
      console.error("Failed to seed initial super admin:", seedErr);
    }
  } else {
    console.warn(`Database connection warning: ${dbStatus.error}`);
  }

  app.listen(env.PORT, () => {
    console.log(
      `Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`,
    );
    console.log(
      `Swagger documentation available at http://localhost:${env.PORT}/api/docs`,
    );
    console.log(
      `Health check endpoint at http://localhost:${env.PORT}/api/v1/health`,
    );
  });
};

startServer().catch((err) => {
  console.error("Fatal error starting server:", err);
  process.exit(1);
});
