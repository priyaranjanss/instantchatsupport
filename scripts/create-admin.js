const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

async function createAdmin() {
  try {
    const email = process.argv[2] || "admin@example.com";
    const password = process.argv[3] || "admin123";
    const name = process.argv[4] || "Admin User";

    console.log("Creating super-admin user...");
    console.log(`Email: ${email}`);
    console.log(`Name: ${name}`);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      // Update existing user to super-admin
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.update({
        where: { email },
        data: {
          role: "SUPER_ADMIN",
          password: hashedPassword,
          name,
          emailVerified: true, // Admin users don't need email verification
          emailVerificationToken: null,
          emailVerificationExpires: null,
        },
      });
      console.log("✅ Existing user updated to SUPER_ADMIN role!");
    } else {
      // Create new super-admin user
      const hashedPassword = await bcrypt.hash(password, 10);
      await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: "SUPER_ADMIN",
          emailVerified: true, // Super-admins don't need email verification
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

    console.log("\n📝 Login Credentials:");
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log("\n⚠️  Please change the password after first login!");
  } catch (error) {
    console.error("❌ Error creating admin user:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
