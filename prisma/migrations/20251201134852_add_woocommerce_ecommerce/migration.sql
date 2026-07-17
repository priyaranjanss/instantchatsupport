-- AlterTable
ALTER TABLE "chatbots" ADD COLUMN "woocommerceDomain" TEXT,
ADD COLUMN "woocommerceConsumerKey" TEXT,
ADD COLUMN "woocommerceConsumerSecret" TEXT,
ADD COLUMN "woocommerceEnabled" BOOLEAN NOT NULL DEFAULT false;





