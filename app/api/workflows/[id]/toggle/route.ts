import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req);
    const { id } = await params;
    const existing = await prisma.workflow.findFirst({
      where: { id, userId: user.userId },
    });

    if (!existing) return jsonError("Workflow not found", 404);

    const workflow = await prisma.workflow.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    return NextResponse.json(workflow);
  } catch (error) {
    return routeError("Error toggling workflow:", error, "Failed to toggle workflow");
  }
}
