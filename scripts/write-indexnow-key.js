const fs = require("fs");
const path = require("path");

const key = (process.env.INDEXNOW_KEY || "").trim();
if (!key) {
  console.log("IndexNow: INDEXNOW_KEY is unset, skipping key file.");
  process.exit(0);
}
if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error("IndexNow: INDEXNOW_KEY must be 8–128 letters, numbers, or hyphens.");
  process.exit(0);
}

const file = path.join(process.cwd(), "public", `${key}.txt`);
fs.writeFileSync(file, key);
console.log(`IndexNow: wrote public/${key}.txt`);
