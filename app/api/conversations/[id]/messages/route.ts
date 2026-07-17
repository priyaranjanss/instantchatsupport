import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleOptions, handleCors, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { verifyToken } from "@/lib/auth";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";

// OPTIONS handler for CORS
export async function OPTIONS(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      select: { chatbotId: true },
    });
    if (conversation) {
      return handleOptionsWithChatbot(request, conversation.chatbotId);
    }
    return handleOptions();
  } catch {
    return handleOptions();
  }
}

// Get messages for conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    // Check if conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      const response = NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
      try {
        const conversation = await prisma.conversation.findUnique({
          where: { id: id },
          select: { chatbotId: true },
        });
        if (conversation) {
          return handleCorsWithChatbot(response, request, conversation.chatbotId);
        }
      } catch { }
      return handleCors(response);
    }

    const chatbotId = conversation.chatbotId;

    // Check authorization - token varsa admin kontrolü yap
    const token = request.headers.get("authorization")?.split(" ")[1];

    if (token) {
      // Admin/dashboard isteği - user ownership kontrolü
      const user = await verifyToken(token);
      if (!user) {
        const response = NextResponse.json(
          { error: "Invalid token" },
          { status: 401 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      if (conversation.chatbot.userId !== user.userId) {
        const response = NextResponse.json(
          { error: "Forbidden" },
          { status: 403 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    } else {
      // Widget isteği - widget güvenlik kontrolü
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse; // Güvenlik hatası
      }

      // Chatbot aktif mi kontrol et
      if (!conversation.chatbot.isActive) {
        const response = NextResponse.json(
          { error: "Chatbot is not active" },
          { status: 403 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
    });

    // Include conversation status in response for widget to detect closed conversations
    const response = NextResponse.json({
      messages,
      conversation: {
        id: conversation.id,
        status: conversation.status,
        rating: conversation.rating,
      }
    });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Get messages error:", error);
    const response = NextResponse.json(
      { error: "Mesajlar yüklenemedi" },
      { status: 500 }
    );
    // id is already defined at function scope, but TypeScript needs it here
    const conversationId = id;
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { chatbotId: true },
      });
      if (conversation) {
        return handleCorsWithChatbot(response, request, conversation.chatbotId);
      }
    } catch { }
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { chatbotId: true },
      });
      if (conversation) {
        return handleCorsWithChatbot(response, request, conversation.chatbotId);
      }
    } catch { }
    return handleCors(response);
  }
}

// Send message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { content, sender, fileUrl, fileName, fileType, fileSize } = await request.json();

    // Check authentication for AGENT messages (admin messages require auth)
    // Conversation'ı al
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      const response = NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
      try {
        const conversation = await prisma.conversation.findUnique({
          where: { id: id },
          select: { chatbotId: true },
        });
        if (conversation) {
          return handleCorsWithChatbot(response, request, conversation.chatbotId);
        }
      } catch { }
      return handleCors(response);
    }

    const chatbotId = conversation.chatbotId;

    if (sender === "AGENT") {
      // AGENT mesajları için authentication gerekli
      const token = request.headers.get("authorization")?.split(" ")[1];
      if (!token) {
        const response = NextResponse.json(
          { error: "Unauthorized - Agent messages require authentication" },
          { status: 401 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      const user = await verifyToken(token);
      if (!user) {
        const response = NextResponse.json(
          { error: "Invalid token" },
          { status: 401 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      if (conversation.chatbot.userId !== user.userId) {
        const response = NextResponse.json(
          { error: "Forbidden" },
          { status: 403 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    } else {
      // USER veya BOT mesajları için widget güvenlik kontrolü
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse; // Güvenlik hatası
      }

    }

    if (!sender) {
      const response = NextResponse.json(
        { error: "Sender is required" },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Content is optional if file is provided
    if (!content && !fileUrl) {
      const response = NextResponse.json(
        { error: "Message content or file is required" },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Validate sender
    const validSenders = ["USER", "BOT", "AGENT"];
    if (!validSenders.includes(sender)) {
      const response = NextResponse.json(
        { error: "Invalid sender type" },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        content: content || '',
        sender,
        fileUrl,
        fileName,
        fileType,
        fileSize,
      },
    });

    // Update conversation's updatedAt
    await prisma.conversation.update({
      where: { id: id },
      data: { updatedAt: new Date() },
    });

    const response = NextResponse.json(message);
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Send message error:", error);
    const response = NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { id: id },
        select: { chatbotId: true },
      });
      if (conversation) {
        return handleCorsWithChatbot(response, request, conversation.chatbotId);
      }
    } catch { }
    return handleCors(response);
  }
}

