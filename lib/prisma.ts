import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}

if (typeof window === "undefined") {
  void import("@/lib/legacy-user-roles").then(({ scheduleLegacyRoleMigration }) => {
    scheduleLegacyRoleMigration();
  });
}

export async function ensurePrismaConnection() {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
  } catch (error) {
    console.error("Prisma connection lost, attempting to reconnect...");
    try {
      await prisma.$disconnect();
      await prisma.$connect();
      console.log("Prisma reconnected successfully");
    } catch (reconnectError) {
      console.error("Failed to reconnect Prisma:", reconnectError);
      throw reconnectError;
    }
  }
}

if (process.env.NODE_ENV === "production") {
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
  });
}
