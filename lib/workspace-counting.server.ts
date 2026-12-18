import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/roles";

/**
 * Ids of every workspace left out of platform counts: all super admin
 * accounts, and every customer workspace a super admin marked as testing.
 * Server only.
 */
export async function getExcludedUserIds(): Promise<string[]> {
  const rows = await prisma.user.findMany({
    where: { OR: [{ role: ROLES.SUPER_ADMIN }, { excludedFromCounts: true }] },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}
