import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/workflows/[id]/toggle - Toggle workflow active status
export async function POST(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        const token = req.headers.get("authorization")?.split(" ")[1];
        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await verifyToken(token);
        if (!user?.userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Verify ownership
        const existing = await prisma.workflow.findFirst({
            where: {
                id: params.id,
                userId: user.userId,
            },
        });

        if (!existing) {
            return NextResponse.json(
                { error: "Workflow not found" },
                { status: 404 }
            );
        }

        const workflow = await prisma.workflow.update({
            where: { id: params.id },
            data: {
                isActive: !existing.isActive,
            },
        });

        return NextResponse.json(workflow);
    } catch (error: any) {
        console.error("Error toggling workflow:", error);
        return NextResponse.json(
            { error: "Failed to toggle workflow" },
            { status: 500 }
        );
    }
}
