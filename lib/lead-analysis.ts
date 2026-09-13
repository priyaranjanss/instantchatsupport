import { prisma } from "@/lib/prisma";
import { getChatClient, getChatModel } from "@/lib/ai-config";

const chatClient = getChatClient();

const LEAD_SUMMARY = {
  id: true,
  name: true,
  email: true,
  phone: true,
  company: true,
  status: true,
  source: true,
  conversationId: true,
  chatbotId: true,
} as const;

export async function analyzeConversationForLead(conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 50,
      },
      chatbot: {
        select: { id: true, name: true, userId: true },
      },
    },
  });

  if (!conversation) {
    throw new Error("Conversation not found");
  }

  const conversationText = conversation.messages
    .map((msg) => {
      const sender =
        msg.sender === "USER" ? "Customer" : msg.sender === "BOT" ? "AI Assistant" : "Agent";
      return `${sender}: ${msg.content}`;
    })
    .join("\n");

  const analysisPrompt = `Analyze this customer conversation and determine if this is a potential lead (potential customer).

CONVERSATION:
${conversationText}

CUSTOMER INFO:
Name: ${conversation.visitorName || "Unknown"}
Email: ${conversation.visitorEmail || "Not provided"}

Respond ONLY with valid JSON in this exact format:
{
  "isLead": true,
  "confidence": 85,
  "name": "extracted name",
  "email": "extracted email or null",
  "phone": "extracted phone or null",
  "company": "extracted company or null",
  "position": "extracted position or null",
  "interests": ["interest1"],
  "keyInformation": "Important details",
  "notes": "Summary",
  "estimatedValue": 1000,
  "source": "CHATBOT"
}`;

  const completion = await chatClient.chat.completions.create({
    model: getChatModel(),
    messages: [
      {
        role: "system",
        content: "You are a lead analysis AI. Extract information and respond ONLY with valid JSON.",
      },
      { role: "user", content: analysisPrompt },
    ],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  let cleanResponse = (completion.choices[0]?.message?.content || "{}").trim();
  if (cleanResponse.startsWith("```")) {
    cleanResponse = cleanResponse.replace(/```json\n?/g, "").replace(/```\n?/g, "");
  }

  const leadData = JSON.parse(cleanResponse);

  if (!leadData.isLead) {
    return { message: "Not identified as a lead", analysis: leadData, lead: null };
  }

  const existingLead = await prisma.lead.findFirst({
    where: { conversationId: conversation.id },
    select: LEAD_SUMMARY,
  });

  if (existingLead) {
    return { message: "Lead already exists for this conversation", lead: existingLead, analysis: leadData };
  }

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
    select: LEAD_SUMMARY,
  });

  await prisma.notification.create({
    data: {
      userId: conversation.chatbot.userId,
      type: "NEW_LEAD",
      title: "New Lead Captured",
      message: `AI detected a potential lead: ${lead.name} from ${conversation.chatbot.name}`,
      leadId: lead.id,
      conversationId: conversation.id,
    },
  }).catch((err) => {
    console.error("Failed to create notification:", err);
  });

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

  return { message: "Lead created successfully", lead, analysis: leadData };
}
