import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/workflows/[id] - Get workflow details
export async function GET(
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

        const workflow = await prisma.workflow.findFirst({
            where: {
                id: params.id,
                userId: user.userId,
            },
            include: {
                chatbot: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                executions: {
                    take: 10,
                    orderBy: {
                        executedAt: "desc",
                    },
                },
            },
        });

        if (!workflow) {
            return NextResponse.json(
                { error: "Workflow not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(workflow);
    } catch (error: any) {
        console.error("Error fetching workflow:", error);
        return NextResponse.json(
            { error: "Failed to fetch workflow" },
            { status: 500 }
        );
    }
}

// PUT /api/workflows/[id] - Update workflow
export async function PUT(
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

        const body = await req.json();
        const { name, description, nodes, edges, isActive } = body;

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
                ...(name && { name }),
                ...(description !== undefined && { description }),
                ...(nodes && { nodes }),
                ...(edges && { edges }),
                ...(isActive !== undefined && { isActive }),
            },
            include: {
                chatbot: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json(workflow);
    } catch (error: any) {
        console.error("Error updating workflow:", error);
        return NextResponse.json(
            { error: "Failed to update workflow" },
            { status: 500 }
        );
    }
}

// DELETE /api/workflows/[id] - Delete workflow
export async function DELETE(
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

        await prisma.workflow.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Error deleting workflow:", error);
        return NextResponse.json(
            { error: "Failed to delete workflow" },
            { status: 500 }
        );
    }
}
