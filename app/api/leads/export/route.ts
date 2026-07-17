import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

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
    const format = searchParams.get("format") || "csv";
    const status = searchParams.get("status");
    const chatbotId = searchParams.get("chatbotId");
    const source = searchParams.get("source");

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

    const leads = await prisma.lead.findMany({
      where,
      include: {
        chatbot: {
          select: {
            name: true,
            websiteUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (format === "csv") {
      // Generate CSV
      const headers = [
        "Name",
        "Email",
        "Phone",
        "Company",
        "Position",
        "Status",
        "Source",
        "Chatbot",
        "Value",
        "Probability",
        "Key Information",
        "Notes",
        "Created At",
        "Last Updated",
      ];

      const rows = leads.map((lead) => [
        lead.name,
        lead.email || "",
        lead.phone || "",
        lead.company || "",
        lead.position || "",
        lead.status,
        lead.source,
        lead.chatbot.name,
        lead.value || "",
        lead.probability || "",
        (lead.keyInformation || "").replace(/[\n\r]/g, " "),
        (lead.notes || "").replace(/[\n\r]/g, " "),
        new Date(lead.createdAt).toISOString(),
        new Date(lead.updatedAt).toISOString(),
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    } else {
      // Return JSON for other formats
      return NextResponse.json(leads);
    }
  } catch (error) {
    console.error("Export leads error:", error);
    return NextResponse.json(
      { error: "Failed to export leads" },
      { status: 500 }
    );
  }
}













