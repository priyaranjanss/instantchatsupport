/**
 * Seed a Super Admin (run multiple times for multiple accounts).
 * Super Admins are platform operators — no subscription / plan.
 * Usage: node scripts/seed-super-admin.js <email> <password> [name]
 *    or: npm run seed:super-admin -- email@example.com secret123 "Name"
 */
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

  console.log(`Super Admin ready: ${email}`);
  console.log("Sign in at /login → redirects to /super-admin");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
