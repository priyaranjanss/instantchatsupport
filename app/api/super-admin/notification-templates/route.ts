import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

/** A Prisma client generated before the notificationTemplate model exists cannot serve these routes. */
function modelUnavailable() {
  if (!prisma) {
    console.error("Prisma client is not available");
    return jsonError("Database connection error: Prisma client not initialized", 500);
  }
  if (!prisma.notificationTemplate) {
    console.error("notificationTemplate model not available in Prisma client");
    console.error("Available models:", Object.keys(prisma).filter(key => !key.startsWith('$') && !key.startsWith('_')));
    return jsonError(
      "Database connection error: notificationTemplate model not found. Please restart the server.",
      500
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    try {
      await requireSuperAdmin(request);
    } catch (authError) {
      return routeError("Auth error:", authError, "Authentication failed");
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    const unavailable = modelUnavailable();
    if (unavailable) return unavailable;

    const where: any = {};

    if (category && category !== "all") {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { title: { contains: search } },
        { message: { contains: search } },
      ];
    }

    const templates = await prisma.notificationTemplate.findMany({
      where,
      orderBy: { usageCount: "desc" },
    });

    return NextResponse.json(templates);
  } catch (error: any) {
    console.error("Error fetching templates:", error);
    console.error("Error stack:", error.stack);
    return NextResponse.json(
      {
        error: error.message || "Failed to fetch templates",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined
      },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    try {
      await requireSuperAdmin(request);
    } catch (authError) {
      return routeError("Auth error:", authError, "Authentication failed");
    }

    const body = await request.json();
    const { name, title, message, category, tags, variables } = body;

    if (!name || !title || !message) {
      return jsonError("Name, title, and message are required", 400);
    }

    const unavailable = modelUnavailable();
    if (unavailable) return unavailable;

    const template = await prisma.notificationTemplate.create({
      data: {
        name,
        title,
        message,
        category: category || null,
        tags: tags || [],
        variables: variables || [],
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error: any) {
    console.error("Error creating template:", error);
    console.error("Error stack:", error.stack);
    console.error("Error name:", error.name);
    console.error("Error code:", error.code);

    if (error.code === 'P2002') {
      return jsonError("A template with this name already exists", 400);
    }
    if (error.code === 'P1001') {
      return jsonError("Cannot reach database server. Please check your connection.", 500);
    }

    return NextResponse.json(
      {
        error: error.message || "Failed to create template",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined
      },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}
