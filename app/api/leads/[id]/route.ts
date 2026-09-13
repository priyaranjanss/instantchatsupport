import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, jsonError, routeError } from "@/lib/api-route";

type RouteParams = { params: Promise<{ id: string }> };

const CHATBOT_SUMMARY = {
  select: { id: true, name: true, websiteUrl: true },
} as const;

const CONVERSATION_SUMMARY = {
  select: { id: true, status: true, createdAt: true },
} as const;

/** Fields copied straight through when present on the request body. */
const PATCHABLE_FIELDS = [
  "name",
  "email",
  "phone",
  "company",
  "position",
  "status",
  "source",
  "value",
  "probability",
  "notes",
  "keyInformation",
  "interests",
  "tags",
] as const;

// Get a specific lead
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const lead = await prisma.lead.findFirst({
      where: { id, userId: user.userId },
      include: {
        chatbot: CHATBOT_SUMMARY,
        conversation: {
          include: { messages: { orderBy: { createdAt: "asc" } } },
        },
      },
    });

    if (!lead) {
      return jsonError("Lead not found", 404);
    }

    return NextResponse.json(lead);
  } catch (error) {
    return routeError("Get lead error:", error, "Failed to fetch lead");
  }
}

// Update a lead
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const existingLead = await prisma.lead.findFirst({
      where: { id, userId: user.userId },
    });

    if (!existingLead) {
      return jsonError("Lead not found or unauthorized", 404);
    }

    const body = await request.json();
    const data: any = {};

    for (const key of PATCHABLE_FIELDS) {
      if (body[key] !== undefined) data[key] = body[key];
    }
    for (const key of ["lastContactedAt", "expectedCloseDate"] as const) {
      if (body[key] !== undefined) {
        data[key] = body[key] ? new Date(body[key]) : null;
      }
    }

    const lead = await prisma.lead.update({
      where: { id },
      data,
      include: {
        chatbot: CHATBOT_SUMMARY,
        conversation: CONVERSATION_SUMMARY,
      },
    });

    return NextResponse.json(lead);
  } catch (error) {
    return routeError("Update lead error:", error, "Failed to update lead");
  }
}

// Delete a lead
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const existingLead = await prisma.lead.findFirst({
      where: { id, userId: user.userId },
    });

    if (!existingLead) {
      return jsonError("Lead not found or unauthorized", 404);
    }

    await prisma.lead.delete({ where: { id } });

    return NextResponse.json({ message: "Lead deleted successfully" });
  } catch (error) {
    return routeError("Delete lead error:", error, "Failed to delete lead");
  }
}
