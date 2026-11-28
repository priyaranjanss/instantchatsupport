import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/help-desk-ticketing",
  absoluteTitle: true,
  title: "Ticketing System for Small Business | Instant Chat Support",
  description:
    "A simple help desk ticketing system for small teams: turn chats and complaints into tickets with status and priority, reply by email, and let customers track their ticket with an access code.",
});

const content: LandingContent = {
  path: "/help-desk-ticketing",
  breadcrumb: "Help desk ticketing",
  eyebrow: "Help desk & ticketing",
  title: (
    <>
      A ticketing system for small businesses that <span className="text-gradient">starts in chat</span>
    </>
  ),
  description:
    "Most customer problems arrive as a chat message or a complaint, not a neatly filed ticket. Let the AI answer what it can, let customers open a ticket from your chat widget for the rest, and let them check its status without emailing you again.",
  answer: {
    title: "What a small-business ticketing system needs",
    paragraphs: [
      "A ticketing system gives every customer issue a record with an owner and a status, so nothing gets lost in an inbox. Small teams don't need an enterprise help desk with SLA engines and dozens of fields. They need four things: one place where issues land, a clear status, a way to reply, and a way for the customer to check progress.",
      "Here customers open tickets from a submission page linked in your chat widget, with no account needed. Each ticket is tied to the chatbot it came from and has a status, a priority, and a message thread. The customer gets a private access code by email to track it.",
      "Because chat and tickets live in the same workspace, the AI can deflect simple questions first. Only real issues become tickets.",
    ],
  },
  cards: {
    eyebrow: "Features",
    title: "Everything a small support team uses daily",
    items: [
      { title: "Tickets from the widget", body: "The chat widget links to a ticket form, so an issue the AI can't solve is tracked after the chat ends." },
      { title: "No account needed", body: "Customers file a ticket with their name and email. They don't have to sign up for anything." },
      { title: "Status and priority", body: "Track where every ticket stands, from open to resolved, and set a priority on each one." },
      { title: "Customer ticket portal", body: "Customers look up their ticket with their email and a private access code, and reply there." },
      { title: "Email on every reply", body: "When your team answers, the customer gets an email, so they don't need to keep checking." },
      { title: "One list per chatbot", body: "Tickets are tied to the chatbot they came from and managed from your dashboard." },
    ],
  },
  table: {
    eyebrow: "Compared",
    title: "Shared email inbox vs. a ticketing system",
    columns: ["", "Shared email inbox", "Instant Chat Support tickets"],
    rows: [
      ["Where does it stand?", "Unclear; replies cross", "Every ticket has a status and a priority"],
      ["Customer checks progress", "Emails again to ask", "Looks it up with an access code"],
      ["Repeat questions", "Answered by hand every time", "AI answers in chat before a ticket exists"],
      ["Context", "Spread over email threads", "Every reply in one ticket thread"],
      ["Cost", "Free, but it doesn't scale", "Free plan to start, paid plans in INR"],
    ],
  },
  faq: {
    title: "Ticketing questions",
    items: [
      {
        question: "Is there a free ticketing system for small business?",
        answer:
          "Yes. Ticketing is included on the free plan along with the AI chatbot and inbox, so you can try the whole workflow before paying. Paid plans raise the monthly limits.",
      },
      {
        question: "How do customers check the status of their ticket?",
        answer:
          "When a ticket is created, the customer receives a private access code by email. On the ticket tracking page they enter their name, email, and that code to see the status and reply.",
      },
      {
        question: "How do I prioritise support tickets?",
        answer:
          "Set a priority on each ticket and work the highest first. A good rule for small teams: anything blocking a payment or an order comes first, broken features next, and general questions after that.",
      },
      {
        question: "How can I reduce the number of support tickets?",
        answer:
          "Answer the common questions before they become tickets. Put your FAQs, policies, and guides into the chatbot's knowledge base so it replies instantly, and review resolved tickets each month for questions to add.",
      },
      {
        question: "Can I use it as a complaint management system?",
        answer:
          "Yes, for customer complaints arriving through your website. Each complaint is filed as a ticket with a status, a priority, and a reply history, and the customer can track it with their access code.",
      },
    ],
  },
  related: pickLinks("/customer-support-software", "/live-chat", "/enquiry-management"),
};

export default function HelpDeskTicketingPage() {
  return <LandingPage content={content} />;
}
