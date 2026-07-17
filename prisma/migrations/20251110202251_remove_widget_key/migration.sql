/*
  Warnings:

  - You are about to drop the column `requireWidgetKey` on the `chatbots` table. All the data in the column will be lost.
  - You are about to drop the column `widgetKey` on the `chatbots` table. All the data in the column will be lost.
  - You are about to drop the column `widgetKeyEnabled` on the `chatbots` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "chatbots_widgetKey_key";

-- AlterTable
ALTER TABLE "chatbots" DROP COLUMN "requireWidgetKey",
DROP COLUMN "widgetKey",
DROP COLUMN "widgetKeyEnabled";
