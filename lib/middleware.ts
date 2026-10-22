import { NextRequest } from "next/server";
import { verifyToken, tokenVersionMatches } from "./auth";
import { getTokenFromRequest } from "./auth-cookie";
import { isSuperAdmin } from "./roles";
import { prisma } from "./prisma";

export function getAuthUser(request: NextRequest) {
  const token = getTokenFromRequest(request);
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuth(request: NextRequest) {
  const user = getAuthUser(request);

  if (!user) {
    throw new Error("Unauthorized");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { isSuspended: true, tokenVersion: true },
  });

  // If the user record no longer exists in the database (e.g. deleted),
  // treat the request as unauthorized so the client will be required to
  // re-authenticate / sign out.
  if (!dbUser || !tokenVersionMatches(user, dbUser.tokenVersion)) {
    throw new Error("Unauthorized");
  }

  if (dbUser.isSuspended) {
    throw new Error("Account suspended");
  }

  return user;
}

/** Requires super-admin (platform operator) access */
export async function requireSuperAdmin(request: NextRequest) {
  const user = await requireAuth(request);

  if (!isSuperAdmin(user.role)) {
    throw new Error("Forbidden");
  }

  return user;
}
