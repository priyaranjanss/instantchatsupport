/**
 * One-time production schema sync. Runs only on a Vercel production build.
 * Does not pass --accept-data-loss. Preview, local, and development builds skip it.
 */
const { execSync } = require("child_process");

if (process.env.VERCEL_ENV !== "production") {
  console.log("Skipping prisma db push (VERCEL_ENV is not production).");
  process.exit(0);
}

console.log("Running prisma db push for this production build.");
execSync("prisma db push --skip-generate", { stdio: "inherit" });
