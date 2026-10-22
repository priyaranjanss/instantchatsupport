#!/usr/bin/env node
/**
 * One-time migration: move chat uploads from public/uploads (publicly served)
 * into the private UPLOAD_DIR store. DB references stay as /uploads/<file>;
 * they are now served (signed/authenticated) by /api/uploads/[...path].
 *
 * Files still referenced as public branding (SiteSettings logo/favicon,
 * chatbot appearance settings) are left in public/uploads so marketing pages
 * keep working with plain /uploads/<file> URLs.
 *
 * Usage: node scripts/migrate-uploads.js
 */
const fs = require("fs");
const path = require("path");

const PUBLIC_DIR = path.resolve(process.cwd(), "public", "uploads");
const PRIVATE_DIR = path.resolve(
  process.cwd(),
  process.env.UPLOAD_DIR || "storage/uploads"
);

// Generated upload names: <timestamp>-<random>.<ext>
const GENERATED_NAME = /^[0-9]+-[a-z0-9]+\.[a-z0-9]+$/i;
const UPLOAD_REF = /\/uploads\/([0-9]+-[a-z0-9]+\.[a-z0-9]+)/gi;
const UPLOAD_EXTS = new Set([
  "jpg", "jpeg", "png", "gif", "webp", "pdf", "doc", "docx", "txt",
]);

function loadDotEnv() {
  try {
    const text = fs.readFileSync(path.resolve(process.cwd(), ".env"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  } catch {}
}

/** Filenames referenced by public-facing branding fields. */
async function brandingRefs() {
  loadDotEnv();
  const keep = new Set();
  try {
    const { PrismaClient } = require("@prisma/client");
    const prisma = new PrismaClient();
    try {
      const [settings, chatbots] = await Promise.all([
        prisma.siteSettings.findMany({ select: { logoUrl: true, faviconUrl: true } }),
        prisma.chatbot.findMany({ select: { appearanceSettings: true } }),
      ]);
      const texts = [
        ...settings.flatMap((s) => [s.logoUrl, s.faviconUrl]),
        ...chatbots.map((c) => (typeof c.appearanceSettings === "string" ? c.appearanceSettings : JSON.stringify(c.appearanceSettings ?? ""))),
      ];
      for (const text of texts) {
        if (!text || typeof text !== "string") continue;
        for (const match of text.matchAll(UPLOAD_REF)) keep.add(match[1]);
      }
    } finally {
      await prisma.$disconnect();
    }
  } catch (error) {
    console.warn(`Could not check DB branding references (${error.message}); treating all files as chat uploads.`);
  }
  return keep;
}

async function main() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    console.log(`No ${PUBLIC_DIR} - nothing to migrate.`);
    return;
  }
  fs.mkdirSync(PRIVATE_DIR, { recursive: true });

  const keep = await brandingRefs();
  let moved = 0;
  let kept = 0;

  for (const entry of fs.readdirSync(PUBLIC_DIR, { withFileTypes: true })) {
    if (!entry.isFile()) continue; // branding/ subdir and others stay put
    const name = entry.name;
    const ext = name.split(".").pop()?.toLowerCase() || "";
    if (!GENERATED_NAME.test(name) || !UPLOAD_EXTS.has(ext)) {
      kept++;
      continue;
    }
    if (keep.has(name)) {
      console.log(`Keep (referenced as branding): ${name}`);
      kept++;
      continue;
    }
    const target = path.join(PRIVATE_DIR, name);
    if (fs.existsSync(target)) {
      console.log(`Skip (already in private store): ${name}`);
      continue;
    }
    fs.renameSync(path.join(PUBLIC_DIR, name), target);
    moved++;
  }
  console.log(`Moved ${moved} file(s) to ${PRIVATE_DIR}; left ${kept} file(s) in public/uploads.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
