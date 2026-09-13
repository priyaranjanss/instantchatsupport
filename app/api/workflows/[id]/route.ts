import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

async function loadOwnedWorkflow(userId: string, id: string) {
  return prisma.workflow.findFirst({
    where: { id, userId },
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req);
    const { id } = await params;
    const workflow = await prisma.workflow.findFirst({
      where: { id, userId: user.userId },
      include: {
        chatbot: { select: { id: true, name: true } },
        executions: { take: 10, orderBy: { executedAt: "desc" } },
      },
    });

    if (!workflow) return jsonError("Workflow not found", 404);
    return NextResponse.json(workflow);
  } catch (error) {
    return routeError("Error fetching workflow:", error, "Failed to fetch workflow");
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req);
    const { id } = await params;
    const existing = await loadOwnedWorkflow(user.userId, id);
    if (!existing) return jsonError("Workflow not found", 404);

    const { name, description, nodes, edges, isActive } = await req.json();
    const workflow = await prisma.workflow.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(nodes && { nodes }),
        ...(edges && { edges }),
        ...(isActive !== undefined && { isActive }),
      },
      include: {
        chatbot: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(workflow);
  } catch (error) {
    return routeError("Error updating workflow:", error, "Failed to update workflow");
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req);
    const { id } = await params;
    const existing = await loadOwnedWorkflow(user.userId, id);
    if (!existing) return jsonError("Workflow not found", 404);

    await prisma.workflow.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Error deleting workflow:", error, "Failed to delete workflow");
  }
}
