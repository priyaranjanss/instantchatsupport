// Script to fix Prisma client generation issues
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing Prisma client...\n');

try {
  // Try to remove .prisma folder if it exists
  const prismaPath = path.join(process.cwd(), 'node_modules', '.prisma');
  if (fs.existsSync(prismaPath)) {
    console.log('Removing old Prisma client...');
    try {
      require('rimraf').sync(prismaPath);
    } catch (e) {
      // If rimraf doesn't work, try fs.rmSync (Node 14+)
      try {
        fs.rmSync(prismaPath, { recursive: true, force: true });
      } catch (e2) {
        console.log('⚠️  Could not remove .prisma folder. Please close Next.js dev server and try again.');
      }
    }
  }

  console.log('Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });
  console.log('\n✅ Prisma client generated successfully!');
} catch (error) {
  console.error('\n❌ Error:', error.message);
  console.log('\n💡 Solution: Please close Next.js dev server (Ctrl+C) and run:');
  console.log('   npx prisma generate');
}






