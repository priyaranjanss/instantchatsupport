import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/live-chat",
  absoluteTitle: true,
  title: "Live Chat Software for Websites in India | Instant Chat Support",
  description:
    "Live chat software for websites in India. AI answers from your own content, a person can take over, and you can start on the free plan. Paid plans are in rupees.",
});

const content: LandingContent = {
  path: "/live-chat",
  breadcrumb: "Live chat",
  eyebrow: "Live chat software",
  title: (
    <>
      Live chat software for your website, <span className="text-gradient">with AI that replies first</span>
    </>
  ),
  description:
    "Most live chat tools only work while someone is watching the inbox. Here an AI assistant answers straight away from your own content, at any hour, and a person takes over whenever it's needed.",
  answer: {
    title: "What live chat on a website actually needs to do",
    paragraphs: [
      "Live chat is a chat window on your website where visitors type a question and get a reply while they are still on the page. It works when replies are fast. A chat that waits hours for an answer is just a slower contact form.",
      "Small teams can't watch a chat window all day. So every chat here gets an instant first answer from an AI trained on your pages, PDFs, and FAQs. Anything it can't handle, or any visitor who asks for a person, is flagged in your inbox for a human to pick up.",
      "You can start on the free plan with one chatbot. Install it with one script tag on any site, or with a plugin on WordPress.",
    ],
  },
  cards: {
    eyebrow: "In the widget",
    title: "What your visitors get",
    items: [
      { title: "Instant answers", body: "Replies come from your knowledge base straight away, at any hour." },
      { title: "A real person when needed", body: "Visitors can ask for a human. You get a notification, and an agent replies in the same chat window." },
      { title: "Pre-chat form", body: "Optionally ask for a name and email before the first message, so you know who you're talking to." },
      { title: "Speech on a phone", body: "The widget fits a phone screen. Visitors can dictate a message in browsers that support speech-to-text." },
      { title: "Visitor ratings", body: "Visitors rate the chat from the widget, and the score shows on the conversation in your inbox." },
      { title: "Chat history", body: "Returning visitors can open a past conversation and continue it instead of starting over." },
    ],
  },
  table: {
    eyebrow: "Compared",
    title: "Traditional live chat vs. AI-first live chat",
    description: "Both put a chat window on your site. The difference is what happens when no one is free to answer.",
    columns: ["", "Traditional live chat", "Instant Chat Support"],
    rows: [
      ["Reply at 2 a.m.", "Offline form; reply the next day", "AI answers from your content right away"],
      ["Repeat questions", "Agents type the same answers every day", "AI handles them; agents see the transcript"],
      ["Visitor wants a person", "Waits in a queue", "Flagged in the inbox with full context"],
      ["Leads", "Copied out of chats by hand", "Contact details saved automatically as leads"],
      ["Follow-up", "Separate help desk tool", "Visitors open a trackable ticket from the widget"],
    ],
  },
  steps: {
    title: "Add live chat to your website in four steps",
    items: [
      { title: "Create a free account", body: "No credit card. You get one chatbot on the free plan." },
      { title: "Add your content", body: "Upload PDFs or import your web pages so the AI can answer common questions." },
      { title: "Install the widget", body: "Paste one script tag before </body>, or install the WordPress plugin." },
      { title: "Answer from the inbox", body: "Watch live chats, reply as a person, and turn the AI off for a conversation." },
    ],
  },
  faq: {
    title: "Live chat questions",
    items: [
      {
        question: "Is there a free live chat for websites?",
        answer:
          "Yes. The free plan includes one chatbot with a monthly conversation allowance, and you don't need a credit card. Paid plans raise the limits and are billed in INR.",
      },
      {
        question: "How does live chat work on a website?",
        answer:
          "A small script loads a chat button in the corner of your pages. When a visitor sends a message, it reaches our servers. The AI replies from your knowledge base, and the conversation appears in your team's inbox, where a person can join at any time.",
      },
      {
        question: "Do I need someone online all the time?",
        answer:
          "No. The AI replies whenever nobody is available. When a visitor asks for a human, you get a notification in the dashboard and can reply when you're back.",
      },
      {
        question: "How do I take over a chat from the AI?",
        answer:
          "Open the conversation in your inbox, turn the AI off for that thread, and reply. Your messages are marked as coming from an agent, and quick replies help with common answers.",
      },
      {
        question: "Does the chat work on mobile?",
        answer: "Yes. The widget adapts to phone screens, and visitors can dictate messages with speech-to-text in supported browsers.",
      },
    ],
  },
  related: pickLinks("/customer-support-software", "/help-desk-ticketing", "/integrations"),
};

export default function LiveChatPage() {
  return <LandingPage content={content} />;
}
