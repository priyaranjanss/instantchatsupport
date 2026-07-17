import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { checkLeadLimit } from "@/lib/subscription";

// Get all leads for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const chatbotId = searchParams.get("chatbotId");
    const source = searchParams.get("source");
    const search = searchParams.get("search");

    // Build filter object
    const where: any = {
      userId: user.userId,
    };

    if (status) {
      where.status = status;
    }

    if (chatbotId) {
      where.chatbotId = chatbotId;
    }

    if (source) {
      where.source = source;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { company: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      include: {
        chatbot: {
          select: {
            id: true,
            name: true,
            websiteUrl: true,
          },
        },
        conversation: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(leads);
  } catch (error) {
    console.error("Get leads error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leads" },
      { status: 500 }
    );
  }
}

// Create a new lead
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await request.json();
    const {
      chatbotId,
      conversationId,
      name,
      email,
      phone,
      company,
      position,
      status,
      source,
      value,
      probability,
      notes,
      keyInformation,
      interests,
      tags,
      lastContactedAt,
      expectedCloseDate,
    } = body;

    // Validate required fields
    if (!chatbotId || !name) {
      return NextResponse.json(
        { error: "Chatbot ID and name are required" },
        { status: 400 }
      );
    }

    // Verify chatbot belongs to user
    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: chatbotId,
        userId: user.userId,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found or unauthorized" },
        { status: 404 }
      );
    }

    // Check lead limit
    const limitCheck = await checkLeadLimit(user.userId);

    if (!limitCheck.canCreate) {
      return NextResponse.json(
        {
          error: limitCheck.error || "You have reached your monthly lead limit",
          limitInfo: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            plan: limitCheck.plan,
            resetDate: limitCheck.resetDate,
          }
        },
        { status: 403 }
      );
    }

    const lead = await prisma.lead.create({
      data: {
        userId: user.userId,
        chatbotId,
        conversationId,
        name,
        email,
        phone,
        company,
        position,
        status: status || "NEW",
        source: source || "CHATBOT",
        value,
        probability,
        notes,
        keyInformation,
        interests: interests || [],
        tags: tags || [],
        lastContactedAt: lastContactedAt ? new Date(lastContactedAt) : null,
        expectedCloseDate: expectedCloseDate
          ? new Date(expectedCloseDate)
          : null,
      },
      include: {
        chatbot: {
          select: {
            id: true,
            name: true,
            websiteUrl: true,
          },
        },
      },
    });

    // Trigger workflows for lead.created event
    try {
      const { triggerWorkflows } = await import("@/lib/workflow/workflow-engine");
      await triggerWorkflows("lead.created", {
        chatbotId,
        userId: user.userId,
        lead,
      });
    } catch (error) {
      console.error("Error triggering workflows:", error);
    }

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Create lead error:", error);
    return NextResponse.json(
      { error: "Failed to create lead" },
      { status: 500 }
    );
  }
}











