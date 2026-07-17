-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL,
    "siteName" TEXT NOT NULL DEFAULT 'ChatFlow',
    "siteDescription" TEXT,
    "logoUrl" TEXT,
    "faviconUrl" TEXT,
    "homepageContent" JSONB,
    "termsOfService" TEXT,
    "privacyPolicy" TEXT,
    "primaryColor" TEXT NOT NULL DEFAULT '#6366f1',
    "secondaryColor" TEXT NOT NULL DEFAULT '#8b5cf6',
    "backgroundColor" TEXT,
    "textColor" TEXT,
    "designSettings" JSONB,
    "subscriptionPlans" JSONB,
    "stripeSecretKey" TEXT,
    "stripePublishableKey" TEXT,
    "stripeWebhookSecret" TEXT,
    "stripePriceIds" JSONB,
    "openaiApiKey" TEXT,
    "geminiApiKey" TEXT,
    "otherApiKeys" JSONB,
    "envInfo" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);
