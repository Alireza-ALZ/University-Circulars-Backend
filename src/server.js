import app from "./app.js";
import { env } from "./config/env.js";
import { checkDatabaseConnection } from "./config/database.js";

const startServer = async () => {
  const dbStatus = await checkDatabaseConnection();
  if (dbStatus.isConnected) {
    console.log("Successfully connected to MySQL database.");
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
