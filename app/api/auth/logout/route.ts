import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth-cookie";
import { getAuthUser } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  // Revoke server-side: bumping tokenVersion invalidates the presented
  // cookie and any other sessions for this user.
  const user = getAuthUser(request);
  if (user) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.userId },
        select: { tokenVersion: true },
      });
      if (dbUser) {
        await prisma.user.update({
          where: { id: user.userId },
          data: { tokenVersion: (dbUser.tokenVersion ?? 0) + 1 },
        });
      }
    } catch (err) {
      console.error("Logout token revocation failed:", err);
    }
  }
  const response = NextResponse.json({ success: true });
  return clearAuthCookie(response);
}
