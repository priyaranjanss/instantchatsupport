import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { routeError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const invoices = await prisma.invoice.findMany({
      where: { userId: user.userId },
      orderBy: { issuedAt: "desc" },
    });

    return NextResponse.json({ invoices });
  } catch (error) {
    return routeError("Invoices list error:", error, "Failed to load invoices");
  }
}
