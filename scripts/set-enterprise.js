/**
 * Set a user's subscription to ENTERPRISE plan.
 * Usage: node scripts/set-enterprise.js <email>
 *    or: npm run set:enterprise -- email@example.com
 */
const fs = require("fs");
const path = require("path");

// Load project .env so the script hits the same DB as Next.js
const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || "").trim().toLowerCase();

  if (!email) {
    console.error("Usage: npm run set:enterprise -- <email>");
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing. Set it in .env before running.");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user) {
    console.error(`User not found: ${email}`);
    process.exit(1);
  }

  // Administrative enterprise grants still need a period end so they satisfy
  // the same access contract as paid subscriptions. The subscription access
  // helper intentionally rejects paid records with no payment or period.
  const currentPeriodStart = new Date();
  const currentPeriodEnd = new Date(currentPeriodStart);
  currentPeriodEnd.setFullYear(currentPeriodEnd.getFullYear() + 10);

  const subscription = await prisma.subscription.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      plan: "ENTERPRISE",
      status: "ACTIVE",
      currentPeriodStart,
      currentPeriodEnd,
    },
    update: {
      plan: "ENTERPRISE",
      status: "ACTIVE",
      currentPeriodStart,
      currentPeriodEnd,
    },
  });

  console.log(`✅ ${email} is now on the ENTERPRISE plan.`);
  console.log(`   Subscription ID: ${subscription.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
