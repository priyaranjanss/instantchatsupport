import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { isSuperAdmin } from "@/lib/roles";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return jsonError("Invoice not found", 404);
    if (invoice.userId !== user.userId && !isSuperAdmin(user.role)) {
      return jsonError("Invoice not found", 404);
    }

    return NextResponse.json({ invoice });
  } catch (error) {
    return routeError("Invoice fetch error:", error, "Failed to load invoice");
  }
}
