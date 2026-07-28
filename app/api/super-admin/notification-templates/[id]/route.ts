import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError } from "@/lib/api-route";

/** A Prisma client generated before the notificationTemplate model exists cannot serve these routes. */
function modelUnavailable() {
  if (!prisma || !prisma.notificationTemplate) {
    console.error("Prisma client or notificationTemplate model not available");
    return jsonError("Database connection error", 500);
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    await requireSuperAdmin(request);
    const body = await request.json();

    const unavailable = modelUnavailable();
    if (unavailable) return unavailable;

    const template = await prisma.notificationTemplate.findUnique({
      where: { id: templateId },
    });
    if (!template) {
      return jsonError("Template not found", 404);
    }

    const updatedTemplate = await prisma.notificationTemplate.update({
      where: { id: templateId },
      data: {
        name: body.name,
        title: body.title,
        message: body.message,
        category: body.category !== undefined ? (body.category || null) : undefined,
        tags: body.tags !== undefined ? body.tags : undefined,
        variables: body.variables !== undefined ? body.variables : undefined,
        usageCount: body.usageCount !== undefined ? body.usageCount : undefined,
      },
    });

    return NextResponse.json(updatedTemplate);
  } catch (error: any) {
    console.error("Error updating template:", error);
    return jsonError(
      error.message || "Failed to update template",
      error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    await requireSuperAdmin(request);

    const unavailable = modelUnavailable();
    if (unavailable) return unavailable;

    const template = await prisma.notificationTemplate.findUnique({
      where: { id: templateId },
    });
    if (!template) {
      return jsonError("Template not found", 404);
    }

    await prisma.notificationTemplate.delete({ where: { id: templateId } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting template:", error);
    return jsonError(
      error.message || "Failed to delete template",
      error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500
    );
  }
}
