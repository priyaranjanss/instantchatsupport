import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";

// Update template
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    await requireSuperAdmin(request);
    const body = await request.json();

    // Ensure prisma is properly initialized
    if (!prisma || !prisma.notificationTemplate) {
      console.error("Prisma client or notificationTemplate model not available");
      return NextResponse.json(
        { error: "Database connection error" },
        { status: 500 }
      );
    }

    const template = await prisma.notificationTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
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
    return NextResponse.json(
      { error: error.message || "Failed to update template" },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}

// Delete template
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    await requireSuperAdmin(request);

    // Ensure prisma is properly initialized
    if (!prisma || !prisma.notificationTemplate) {
      console.error("Prisma client or notificationTemplate model not available");
      return NextResponse.json(
        { error: "Database connection error" },
        { status: 500 }
      );
    }

    const template = await prisma.notificationTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    await prisma.notificationTemplate.delete({
      where: { id: templateId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting template:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete template" },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}

