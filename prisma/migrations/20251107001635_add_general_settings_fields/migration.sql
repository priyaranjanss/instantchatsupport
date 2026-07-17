-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "keywords" TEXT;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "copyright" TEXT;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "contactEmail" TEXT;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "contactPhone" TEXT;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "contactAddress" TEXT;
ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "contactWebsite" TEXT;

