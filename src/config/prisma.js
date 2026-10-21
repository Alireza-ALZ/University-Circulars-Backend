import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

/**
 * Check Prisma database connectivity.
 *
 * @returns {Promise<{ isConnected: boolean, error?: string }>}
 */
export const checkDatabaseConnection = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { isConnected: true };
  } catch (error) {
    return { isConnected: false, error: error.message };
  }
};
