const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

async function createSuperAdmin() {
  try {
    const email = process.argv[2] || "admin@example.com";
    const password = process.argv[3] || "admin123";
    const name = process.argv[4] || "Super Admin";

    console.log("Creating super-admin user...");
    console.log(`Email: ${email}`);
    console.log(`Name: ${name}`);

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.update({
        where: { email },
        data: {
          role: "SUPER_ADMIN",
          password: hashedPassword,
          name,
          emailVerified: true,
          emailVerificationToken: null,
          emailVerificationExpires: null,
        },
      });
      console.log("✅ Existing user updated to SUPER_ADMIN role!");
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: "SUPER_ADMIN",
          emailVerified: true,
          subscription: {
            create: {
              plan: "ENTERPRISE",
              status: "ACTIVE",
            },
          },
        },
      });
      console.log("✅ Super-admin user created successfully!");
    }

    console.log("\n📝 Login at /login → redirects to /super-admin");
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log("\n⚠️  Please change the password after first login!");
  } catch (error) {
    console.error("❌ Error creating super-admin user:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();
