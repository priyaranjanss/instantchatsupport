import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/live-chat",
  absoluteTitle: true,
  title: "Free Live Chat for Website with AI | Instant Chat Support",
  description:
    "Add a live chat widget to your website for free. AI answers common questions instantly from your own content, and your team takes over any chat from a shared inbox. Priced in INR.",
});

const content: LandingContent = {
  path: "/live-chat",
  breadcrumb: "Live chat",
  eyebrow: "Live chat software",
  title: (
    <>
      Live chat for your website, <span className="text-gradient">with AI that replies first</span>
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
      { title: "Instant answers", body: "Replies come from your knowledge base straight away, in the language the visitor writes in." },
      { title: "A real person when needed", body: "Visitors can ask for a human. You get a notification, and an agent replies in the same chat window." },
      { title: "Pre-chat form", body: "Optionally ask for a name and email before the first message, so you know who you're talking to." },
      { title: "File sharing", body: "Visitors can attach screenshots, invoices, or documents, and agents can send files back." },
      { title: "Off-hours message", body: "Set what visitors see outside your working hours, so nobody is left waiting without an explanation." },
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
      ["Follow-up", "Separate help desk tool", "Turn the chat into a trackable ticket"],
    ],
  },
  steps: {
    title: "Add live chat to your website in four steps",
    items: [
      { title: "Create a free account", body: "No credit card. You get one chatbot on the free plan." },
      { title: "Add your content", body: "Upload PDFs or import your web pages so the AI can answer common questions." },
      { title: "Install the widget", body: "Paste one script tag before </body>, or install the WordPress plugin." },
      { title: "Answer from the inbox", body: "Watch live chats, reply as a person, assign chats, and turn the AI off for a conversation." },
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
          "No. The AI replies whenever nobody is available, and you can set an off-hours message. When a visitor asks for a human, you get a notification and can reply when you're back.",
      },
      {
        question: "Can several people on my team answer chats?",
        answer:
          "Yes. Conversations land in a shared inbox where they can be assigned, filtered, tagged, and answered with saved quick replies.",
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
