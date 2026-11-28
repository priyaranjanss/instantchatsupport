const { execSync } = require("child_process");

if (process.env.VERCEL_ENV !== "production") {
  console.log("Skipping prisma db push (VERCEL_ENV is not production).");
  process.exit(0);
}

console.log("Running prisma db push for this production build.");
execSync("prisma db push --skip-generate", { stdio: "inherit" });

console.log("Seeding help articles that are not already stored.");
execSync("node --experimental-strip-types scripts/seed-help-articles.ts", {
  stdio: "inherit",
});
