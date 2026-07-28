import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const FALLBACK_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// GET - Get app base URL (public endpoint for widget code)
export async function GET() {
  try {
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { appBaseUrl: true },
    });

    return NextResponse.json({ appBaseUrl: settings?.appBaseUrl || FALLBACK_BASE_URL });
  } catch (error) {
    console.error("Error fetching app base URL:", error);
    // Deliberately 200 so the widget always gets a usable URL.
    return NextResponse.json({ appBaseUrl: FALLBACK_BASE_URL });
  }
}
