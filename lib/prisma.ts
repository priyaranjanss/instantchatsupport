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

  // Warn once at boot if $transaction is unsupported (standalone Mongo, no replica set).
  void import("@/lib/mongo-capability")
    .then(({ supportsTransactions }) => supportsTransactions())
    .then((ok) => {
      if (!ok) {
        console.warn(
          "[prisma] MongoDB transactions unavailable — payments and account deletion fall back to sequential writes. " +
            "Use a replica set (e.g. Atlas M0+) for atomic operations. See md-files/INSTALLATION.md (Transactions / Replica set)."
        );
      }
    })
    .catch(() => {});
}

if (process.env.NODE_ENV === "production") {
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
  });
}
