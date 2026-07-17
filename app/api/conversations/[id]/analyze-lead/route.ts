import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Analyze conversation and extract lead information using AI
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Authentication check - allow both authenticated and internal calls
    const token = request.headers.get("authorization")?.split(" ")[1];
    let user = null;

    if (token) {
      user = await verifyToken(token);
      if (!user) {
        return NextResponse.json(
          { error: "Invalid token" },
          { status: 401 }
        );
      }
    }
    // If no token, this is an internal call (from AI chat endpoint), proceed without auth

    // Get conversation with messages
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 50, // Last 50 messages
        },
        chatbot: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Check if user owns this conversation's chatbot (only if authenticated)
    if (user && conversation.chatbot.userId !== user.userId) {
      return NextResponse.json(
        { error: "Forbidden - You don't have access to this conversation" },
        { status: 403 }
      );
    }

    // Build conversation history for AI
    const conversationText = conversation.messages
      .map((msg) => {
        const sender =
          msg.sender === "USER"
            ? "Customer"
            : msg.sender === "BOT"
              ? "AI Assistant"
              : "Agent";
        return `${sender}: ${msg.content}`;
      })
      .join("\n");

    // AI prompt to analyze and extract lead information
    const analysisPrompt = `Analyze this customer conversation and determine if this is a potential lead (potential customer).

CONVERSATION:
${conversationText}

CUSTOMER INFO:
Name: ${conversation.visitorName || "Unknown"}
Email: ${conversation.visitorEmail || "Not provided"}

Your task:
1. Determine if this is a LEAD (potential customer who showed interest, asked about products/services, pricing, features, or wants to buy)
2. Extract ALL contact information mentioned (name, email, phone, company, position)
3. Identify their interests and what they're looking for
4. Extract key information and important details
5. Estimate deal value if mentioned
6. Rate confidence level (0-100%) that this will convert to a sale

Respond ONLY with valid JSON in this exact format:
{
  "isLead": true/false,
  "confidence": 85,
  "name": "extracted name or ${conversation.visitorName || "Unknown"}",
  "email": "extracted email or ${conversation.visitorEmail || ""}",
  "phone": "extracted phone or null",
  "company": "extracted company or null",
  "position": "extracted position or null",
  "interests": ["interest1", "interest2"],
  "keyInformation": "Important details and context about what customer wants",
  "notes": "Summary of conversation and why this is a lead. Include confidence reasoning.",
  "estimatedValue": 1000,
  "source": "CHATBOT"
}

If NOT a lead (just asking general questions, complaining, or no interest), set isLead to false and only fill name/email fields.`;

    let aiResponse = "";

    // Use the chatbot's AI model
    if (conversation.chatbot.aiModel?.startsWith("gemini-")) {
      const model = genAI.getGenerativeModel({
        model: conversation.chatbot.aiModel,
        systemInstruction:
          "You are a lead analysis AI. Extract information and respond ONLY with valid JSON.",
      });

      const result = await model.generateContent(analysisPrompt);
      aiResponse = result.response.text();
    } else {
      const completion = await openai.chat.completions.create({
        model: conversation.chatbot.aiModel || "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are a lead analysis AI. Extract information and respond ONLY with valid JSON.",
          },
          {
            role: "user",
            content: analysisPrompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      });

      aiResponse = completion.choices[0]?.message?.content || "{}";
    }

    // Parse AI response
    // Clean response if it contains markdown code blocks
    let cleanResponse = aiResponse.trim();
    if (cleanResponse.startsWith("```json")) {
      cleanResponse = cleanResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "");
    } else if (cleanResponse.startsWith("```")) {
      cleanResponse = cleanResponse.replace(/```\n?/g, "");
    }

    const leadData = JSON.parse(cleanResponse);

    // If this is a lead, create it
    if (leadData.isLead) {
      // Check if lead already exists for this conversation
      const existingLead = await prisma.lead.findFirst({
        where: {
          conversationId: conversation.id,
        },
      });

      if (existingLead) {
        return NextResponse.json({
          message: "Lead already exists for this conversation",
          lead: existingLead,
        });
      }

      // Create the lead
      const lead = await prisma.lead.create({
        data: {
          userId: conversation.chatbot.userId,
          chatbotId: conversation.chatbotId,
          conversationId: conversation.id,
          name: leadData.name || conversation.visitorName || "Unknown Lead",
          email: leadData.email || conversation.visitorEmail || null,
          phone: leadData.phone || null,
          company: leadData.company || null,
          position: leadData.position || null,
          status: "NEW",
          source: "CHATBOT",
          value: leadData.estimatedValue || null,
          probability: leadData.confidence || null,
          notes: leadData.notes || null,
          keyInformation: leadData.keyInformation || null,
          interests: leadData.interests || [],
          tags: ["auto-captured", "ai-analyzed"],
        },
        include: {
          chatbot: true,
        },
      });

      // Determine notification recipient: if visitor has an account, notify them; otherwise notify chatbot owner
      let notificationUserId = conversation.chatbot.userId;
      if (conversation.visitorEmail) {
        const visitorUser = await prisma.user.findUnique({
          where: { email: conversation.visitorEmail },
          select: { id: true },
        });
        if (visitorUser) {
          notificationUserId = visitorUser.id;
        }
      }

      // Create notification for user (visitor if registered, otherwise chatbot owner)
      await prisma.notification.create({
        data: {
          userId: notificationUserId,
          type: "NEW_LEAD",
          title: "New Lead Captured",
          message: `AI detected a potential lead: ${lead.name} from ${conversation.chatbot.name}`,
          leadId: lead.id,
          conversationId: conversation.id,
        },
      }).catch((err) => {
        console.error("Failed to create notification:", err);
      });

      // Trigger workflows for lead.created event
      try {
        const { triggerWorkflows } = await import("@/lib/workflow/workflow-engine");
        await triggerWorkflows("lead.created", {
          chatbotId: conversation.chatbotId,
          userId: conversation.chatbot.userId,
          lead,
        });
      } catch (error) {
        console.error("Error triggering workflows:", error);
      }

      return NextResponse.json({
        message: "Lead created successfully",
        lead,
        analysis: leadData,
      });
    } else {
      return NextResponse.json({
        message: "Not identified as a lead",
        analysis: leadData,
      });
    }
  } catch (error) {
    console.error("Lead analysis error:", error);
    return NextResponse.json(
      { error: "Failed to analyze lead" },
      { status: 500 }
    );
  }
}

