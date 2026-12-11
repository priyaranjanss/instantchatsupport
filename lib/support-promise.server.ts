import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { publishedPromise } from "@/lib/support-promise";

export const SUPPORT_PROMISE_TAG = "support-promise";

/** The published promise for public pages, or null when none is set. */
export const getSupportPromise = unstable_cache(
  async () => {
    try {
      const settings = await prisma.siteSettings.findFirst({
        orderBy: { createdAt: "asc" },
        select: { supportPromise: true },
      });
      return publishedPromise(settings?.supportPromise ?? null);
    } catch {
      return null;
    }
  },
  ["support-promise"],
  { revalidate: 300, tags: [SUPPORT_PROMISE_TAG] }
);
