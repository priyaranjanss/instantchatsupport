/**
 * Create the indexes the usage page counts on.
 * Idempotent: an index that already exists is left in place.
 *
 * Usage: node scripts/migrate-usage-indexes.js
 *
 * Prisma MongoDB has no migrate history. This script is the migration.
 * `npx prisma db push` also creates the same indexes from schema.prisma.
 */
const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const INDEXES = [
  {
    collection: "chatbots",
    indexes: [{ key: { userId: 1 }, name: "chatbots_userId_idx" }],
  },
  {
    collection: "leads",
    indexes: [{ key: { userId: 1, createdAt: 1 }, name: "leads_userId_createdAt_idx" }],
  },
];

async function main() {
  for (const spec of INDEXES) {
    try {
      const result = await prisma.$runCommandRaw({
        createIndexes: spec.collection,
        indexes: spec.indexes,
      });
      console.log(`${spec.collection}: created ${JSON.stringify(result)}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/already exists|IndexOptionsConflict|IndexKeySpecsConflict/i.test(message)) {
        console.log(`${spec.collection}: index already exists`);
        continue;
      }
      throw error;
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
