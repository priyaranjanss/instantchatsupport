import { prisma } from "@/lib/prisma";

let cached: boolean | null = null;

/**
 * Prisma interactive $transaction needs a MongoDB replica set (or a sharded
 * cluster). Standalone mongod — the common self-hosted setup — rejects it.
 * Result is memoized; call it once at boot to log a warning too.
 */
export async function supportsTransactions(): Promise<boolean> {
  if (cached !== null) return cached;
  try {
    const res: any = await prisma.$runCommandRaw({ hello: 1 });
    cached = !!(res?.setName || res?.msg === "isdbgrid");
  } catch {
    cached = false;
  }
  return cached;
}

export function isTransactionNotSupported(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return (
    message.includes("Transaction numbers") ||
    message.includes("replica set") ||
    message.includes("not supported by standalone") ||
    message.includes("Only supported in replica set or standalone")
  );
}
