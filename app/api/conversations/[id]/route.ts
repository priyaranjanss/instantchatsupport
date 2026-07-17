import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

// GET single conversation
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: {
        chatbot: true,
        messages: {
          orderBy: { createdAt: "asc" },
        },
        _count: {
          select: { messages: true },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Check if user owns this conversation's chatbot
    if (conversation.chatbot.userId !== user.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("Get conversation error:", error);
    return NextResponse.json(
      { error: "Failed to get conversation" },
      { status: 500 }
    );
  }
}

// PATCH - Update conversation (toggle AI, etc)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: {
        chatbot: true,
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Check if user owns this conversation's chatbot
    if (conversation.chatbot.userId !== user.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { 
      aiEnabled, 
      isResolved, 
      status, 
      priority, 
      notes, 
      rating, 
      feedback, 
      tags 
    } = body;

    const updatedConversation = await prisma.conversation.update({
      where: { id: id },
      data: {
        aiEnabled: aiEnabled !== undefined ? aiEnabled : conversation.aiEnabled,
        isResolved: isResolved !== undefined ? isResolved : conversation.isResolved,
        status: status !== undefined ? status : conversation.status,
        priority: priority !== undefined ? priority : conversation.priority,
        notes: notes !== undefined ? notes : conversation.notes,
        rating: rating !== undefined ? rating : conversation.rating,
        feedback: feedback !== undefined ? feedback : conversation.feedback,
        tags: tags !== undefined ? tags : conversation.tags,
      },
      include: {
        chatbot: true,
        _count: {
          select: { messages: true },
        },
      },
    });

    // Auto-analyze for lead when conversation is closed or resolved
    const newStatus = status || conversation.status;
    const wasntClosed = conversation.status !== "CLOSED" && conversation.status !== "RESOLVED";
    const isNowClosed = newStatus === "CLOSED" || newStatus === "RESOLVED";
    
    if (wasntClosed && isNowClosed) {
      // Trigger lead analysis in background (don't wait for it)
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/conversations/${id}/analyze-lead`, {
        method: 'POST',
        headers: {
          'Authorization': request.headers.get('authorization') || '',
          'Content-Type': 'application/json',
        },
      }).catch(err => {
        console.error('Background lead analysis failed:', err);
      });
    }

    return NextResponse.json(updatedConversation);
  } catch (error) {
    console.error("Update conversation error:", error);
    return NextResponse.json(
      { error: "Failed to update conversation" },
      { status: 500 }
    );
  }
}

// DELETE conversation
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: {
        chatbot: true,
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Check if user owns this conversation's chatbot
    if (conversation.chatbot.userId !== user.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete all messages first
    await prisma.message.deleteMany({
      where: { conversationId: id },
    });

    // Delete conversation
    await prisma.conversation.delete({
      where: { id: id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete conversation error:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation" },
      { status: 500 }
    );
  }
}



