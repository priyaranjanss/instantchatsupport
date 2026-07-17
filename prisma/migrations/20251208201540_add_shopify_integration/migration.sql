-- AlterTable: Add Shopify fields to chatbots table
ALTER TABLE "chatbots" ADD COLUMN IF NOT EXISTS "shopifyStoreUrl" TEXT,
ADD COLUMN IF NOT EXISTS "shopifyAdminApiToken" TEXT,
ADD COLUMN IF NOT EXISTS "shopifyEnabled" BOOLEAN NOT NULL DEFAULT false;
