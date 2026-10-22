const PRIORITIES = new Set(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function parsePublicTicket(body: any):
  | { error: string }
  | {
      data: {
        chatbotId: string;
        name: string;
        email: string;
        subject: string;
        description: string;
        priority: string;
      };
    } {
  const chatbotId = text(body?.chatbotId, 64);
  const name = text(body?.name, 100);
  const email = text(body?.email, 254).toLowerCase();
  const subject = text(body?.subject, 200);
  const description = text(body?.description, 5000);
  const priority = typeof body?.priority === "string" && PRIORITIES.has(body.priority) ? body.priority : "MEDIUM";

  if (!chatbotId || !name || !email || !subject || !description) {
    return { error: "Missing required fields" };
  }
  if (!EMAIL.test(email)) {
    return { error: "Invalid email address" };
  }
  return { data: { chatbotId, name, email, subject, description, priority } };
}
