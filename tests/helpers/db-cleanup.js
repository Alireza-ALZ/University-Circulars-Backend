import { prismaTest } from "./prisma-test.js";

/**
 * Delete all data from all tables in dependency-safe order.
 * Uses deleteMany instead of raw TRUNCATE to respect Prisma's schema.
 */
export const cleanDatabase = async () => {
  assertTestDatabase();
  await prismaTest.ticketReply.deleteMany();
  await prismaTest.ticket.deleteMany();
  await prismaTest.circular.deleteMany();
  await prismaTest.subgroupCategoryAccess.deleteMany();
  await prismaTest.userSubgroupAssignment.deleteMany();
  await prismaTest.userSubgroup.deleteMany();
  await prismaTest.category.deleteMany();
  await prismaTest.user.deleteMany();
};

/**
 * Disconnect the test Prisma client.
 */
export const disconnectTestDb = async () => {
  await prismaTest.$disconnect();
};

const assertTestDatabase = () => {
  const url = process.env.DATABASE_URL || "";
  if (!url.includes("test")) {
    throw new Error(
      `SAFETY GUARD: refusing to clean a database whose URL does not look like a test database.\n` +
        `DATABASE_URL="${url}"\n` +
        `Check that .env.test exists and points at the test database.`,
    );
  }
};
