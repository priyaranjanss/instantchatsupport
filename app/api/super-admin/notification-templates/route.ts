import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";

// Get all templates
export async function GET(request: NextRequest) {
  try {
    // Check authentication first
    let user;
    try {
      user = await requireSuperAdmin(request);
    } catch (authError: any) {
      console.error("Auth error:", authError);
      return NextResponse.json(
        { error: authError.message || "Authentication failed" },
        { status: authError.message === "Unauthorized" ? 401 : 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    // Check if prisma is available
    if (!prisma) {
      console.error("Prisma client is not available");
      return NextResponse.json(
        { error: "Database connection error: Prisma client not initialized" },
        { status: 500 }
      );
    }

    // Check if notificationTemplate model exists
    if (!prisma.notificationTemplate) {
      console.error("notificationTemplate model not available in Prisma client");
      console.error("Available models:", Object.keys(prisma).filter(key => !key.startsWith('$') && !key.startsWith('_')));
      return NextResponse.json(
        { error: "Database connection error: notificationTemplate model not found. Please restart the server." },
        { status: 500 }
      );
    }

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

// Create new template
export async function POST(request: NextRequest) {
  try {
    // Check authentication first
    let user;
    try {
      user = await requireSuperAdmin(request);
    } catch (authError: any) {
      console.error("Auth error:", authError);
      return NextResponse.json(
        { error: authError.message || "Authentication failed" },
        { status: authError.message === "Unauthorized" ? 401 : 403 }
      );
    }

    const body = await request.json();
    const { name, title, message, category, tags, variables } = body;

    if (!name || !title || !message) {
      return NextResponse.json(
        { error: "Name, title, and message are required" },
        { status: 400 }
      );
    }

    // Check if prisma is available
    if (!prisma) {
      console.error("Prisma client is not available");
      return NextResponse.json(
        { error: "Database connection error: Prisma client not initialized" },
        { status: 500 }
      );
    }

    // Check if notificationTemplate model exists
    if (!prisma.notificationTemplate) {
      console.error("notificationTemplate model not available in Prisma client");
      console.error("Available models:", Object.keys(prisma).filter(key => !key.startsWith('$') && !key.startsWith('_')));
      return NextResponse.json(
        { error: "Database connection error: notificationTemplate model not found. Please restart the server." },
        { status: 500 }
      );
    }

    console.log("Creating template with data:", { name, title, category, tagsCount: tags?.length || 0, variablesCount: variables?.length || 0 });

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

    console.log("Template created successfully:", template.id);

    return NextResponse.json(template, { status: 201 });
  } catch (error: any) {
    console.error("Error creating template:", error);
    console.error("Error stack:", error.stack);
    console.error("Error name:", error.name);
    console.error("Error code:", error.code);
    
    // Check for specific Prisma errors
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: "A template with this name already exists" },
        { status: 400 }
      );
    }
    
    if (error.code === 'P1001') {
      return NextResponse.json(
        { error: "Cannot reach database server. Please check your connection." },
        { status: 500 }
      );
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

