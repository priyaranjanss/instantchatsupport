import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/ai-chatbot-trained-on-your-data",
  absoluteTitle: true,
  title: "Train an AI Chatbot on Your Own Data, No Code | Instant Chat Support",
  description:
    "Train a chatbot on your own PDFs, web pages, and FAQs without code or an API key. It answers website visitors from your content only, and you can test what it finds before going live.",
});

const content: LandingContent = {
  path: "/ai-chatbot-trained-on-your-data",
  breadcrumb: "Train on your data",
  eyebrow: "Your knowledge base",
  title: (
    <>
      An AI chatbot trained on <span className="text-gradient">your own data</span>, without code
    </>
  ),
  description:
    "Upload PDFs, import web pages, or write answers by hand. The chatbot answers your customers from that content, not from whatever a general AI model happens to know, and you can check what it will use before it goes live.",
  answer: {
    title: "How do you train a chatbot on your own data?",
    paragraphs: [
      "You don't retrain the AI model itself. That is slow, expensive, and unnecessary for customer questions. Modern chatbots use retrieval: your documents are split into small passages and indexed, and for each question the most relevant passages are found and given to the AI, which writes an answer from them. This is called retrieval-augmented generation, or RAG.",
      "Doing that yourself means building document parsing, chunking, embeddings, a search index, and prompts, usually in Python. Here it is done for you: add content in the dashboard, and it is chunked and indexed automatically. Search combines keyword matching (BM25) with semantic matching, so exact terms like product codes are found as well as questions worded differently from your documents.",
      "There's no OpenAI or other API key to manage. The AI runs on our platform and is included in your plan.",
    ],
  },
  cards: {
    eyebrow: "What you can add",
    title: "Content the chatbot can learn from",
    items: [
      { title: "Documents", body: "PDF, DOCX, TXT, and Markdown files: brochures, price lists, manuals, policies. Text is extracted and indexed automatically." },
      { title: "Web pages by URL", body: "Import an existing page from your website, such as an FAQ, shipping policy, or service page." },
      { title: "Text and Q&A entries", body: "Write structured entries with a title and content for answers you want worded exactly." },
      { title: "Active or inactive", body: "Switch individual entries off without deleting them, for seasonal offers or outdated policies." },
      { title: "Test search", body: "Type a question and see which passages the chatbot would use, before customers ask it." },
      { title: "Custom instructions", body: "Set the tone, the response style, and what the assistant should or shouldn't talk about." },
    ],
  },
  table: {
    eyebrow: "Compared",
    title: "Ways to build a chatbot on your own data",
    columns: ["", "Build it yourself (Python, LangChain, OpenAI)", "Instant Chat Support"],
    rows: [
      ["Time to first answer", "Days to weeks of development", "Minutes: upload and test"],
      ["API keys and AI bills", "Yours to manage", "None; included in the plan"],
      ["Website widget", "Build your own", "One script tag or WordPress plugin"],
      ["When the AI can't answer", "Build handoff yourself", "Shared inbox with human takeover"],
      ["Leads and tickets", "Build or integrate", "Included"],
    ],
  },
  faq: {
    title: "Training questions",
    items: [
      {
        question: "Can I train a chatbot on my own data for free?",
        answer:
          "Yes. The free plan includes one chatbot with its own knowledge base, so you can upload content and test answers before paying.",
      },
      {
        question: "Will the chatbot make things up?",
        answer:
          "It is instructed to answer from your knowledge base, which greatly reduces made-up answers, but no AI is perfect. Use the test search to check coverage, add entries for questions it gets wrong, and let visitors reach a person when needed.",
      },
      {
        question: "Can I train it on my whole website?",
        answer:
          "You can import pages one URL at a time. Start with the pages customers ask about most, such as pricing, shipping, returns, and FAQs, rather than every page.",
      },
      {
        question: "Can it reply in Hindi and other languages?",
        answer:
          "It can reply in the visitor's language, including Hindi, when the AI model supports it. There is no separate translation setting, and answers are still based on your documents, so test a few questions in each language your customers use.",
      },
      {
        question: "Is my data used to train public AI models?",
        answer:
          "Your content is stored in your workspace and used to answer your own chatbot's questions. See the privacy policy for how data is processed.",
      },
    ],
  },
  related: pickLinks("/integrations", "/live-chat", "/chatbot-cost-in-india"),
};

export default function TrainedOnYourDataPage() {
  return <LandingPage content={content} />;
}
