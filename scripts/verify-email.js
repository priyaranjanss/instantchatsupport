const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyEmail() {
  try {
    const user = await prisma.user.update({
      where: { email: 'qweqeq@eqweq.com' },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    console.log('✅ Email verified successfully for:', user.email);
    console.log('User ID:', user.id);
    console.log('Email Verified:', user.emailVerified);
  } catch (error) {
    if (error.code === 'P2025') {
      console.error('❌ User not found with email: user@example.com');
    } else {
      console.error('❌ Error:', error.message);
    }
  } finally {
    await prisma.$disconnect();
  }
}

verifyEmail();





