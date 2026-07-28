import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

const datasourceUrl = process.env.DATABASE_URL;

// Hot-reload can change DATABASE_URL while an old Prisma connection stays open.
if (
  globalForPrisma.prisma &&
  datasourceUrl &&
  globalForPrisma.prismaUrl &&
  globalForPrisma.prismaUrl !== datasourceUrl
) {
  void globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: datasourceUrl ? { db: { url: datasourceUrl } } : undefined,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaUrl = datasourceUrl;
}

if (typeof window === "undefined") {
  void import("@/lib/legacy-user-roles").then(({ scheduleLegacyRoleMigration }) => {
    scheduleLegacyRoleMigration();
  });
}

if (process.env.NODE_ENV === "production") {
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
  });
}
