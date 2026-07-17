import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET - Get app base URL (public endpoint for widget code)
export async function GET(request: NextRequest) {
  try {
    // Get settings from database
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { appBaseUrl: true },
    });
    
    const appBaseUrl = settings?.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    
    return NextResponse.json({ appBaseUrl });
  } catch (error: any) {
    console.error("Error fetching app base URL:", error);
    return NextResponse.json(
      { appBaseUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000" },
      { status: 200 }
    );
  }
}

