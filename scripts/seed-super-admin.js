/**
 * Seed a Super Admin (run multiple times for multiple accounts).
 * Super Admins are platform operators — no subscription / plan.
 * Usage: node scripts/seed-super-admin.js <email> <password> [name]
 *    or: npm run seed:super-admin -- email@example.com secret123 "Name"
 */
const fs = require("fs");
const path = require("path");

// Load project .env so seed hits the same DB as Next.js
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
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  const password = process.argv[3] || "";
  const name = process.argv[4] || "Super Admin";

  if (!email || !password || password.length < 6) {
    console.error("Usage: npm run seed:super-admin -- <email> <password> [name]");
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing. Set it in .env before seeding.");
    process.exit(1);
  }

  let dbName = "unknown";
  try {
    dbName =
      new URL(
        process.env.DATABASE_URL.replace("mongodb+srv://", "https://").replace(
          "mongodb://",
          "http://"
        )
      ).pathname.replace(/^\//, "") || "unknown";
  } catch {
    // ignore parse errors — Prisma will fail clearly if URL is invalid
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      password: hashedPassword,
      name,
      role: "SUPER_ADMIN",
      emailVerified: true,
    },
    update: {
      password: hashedPassword,
      name,
      role: "SUPER_ADMIN",
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
      isSuspended: false,
      lockedUntil: null,
    },
  });

  // Super Admins do not take plans — strip any leftover SA subscriptions
  await prisma.subscription.deleteMany({
    where: { user: { role: "SUPER_ADMIN" } },
  });

  console.log(`Super Admin ready: ${email} (db: ${dbName})`);
  console.log("Sign in at /login → redirects to /super-admin");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
