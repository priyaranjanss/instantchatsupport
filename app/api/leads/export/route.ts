import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "csv";
    const status = searchParams.get("status");
    const chatbotId = searchParams.get("chatbotId");
    const source = searchParams.get("source");

    const where: any = {
      userId: user.userId,
      ...(status && { status }),
      ...(chatbotId && { chatbotId }),
      ...(source && { source }),
    };

    const leads = await prisma.lead.findMany({
      where,
      include: { chatbot: { select: { name: true, websiteUrl: true } } },
      orderBy: { createdAt: "desc" },
    });

    if (format !== "csv") return NextResponse.json(leads);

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

    // Leading = + - @ tab/CR make spreadsheets evaluate visitor-supplied text as a formula.
    const csvCell = (cell: unknown) => {
      const text = String(cell);
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map(csvCell).join(",")),
    ].join("\n");

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    return routeError("Export leads error:", error, "Failed to export leads");
  }
}
