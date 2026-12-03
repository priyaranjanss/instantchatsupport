export type IndustryPageData = {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  breadcrumb: string;
  eyebrow: string;
  headline: string;
  description: string;
  answerTitle: string;
  paragraphs: string[];
  cards: { title: string; body: string }[];
  steps: { title: string; body: string }[];
  faq: { question: string; answer: string }[];
  related: string[];
};

export const INDUSTRIES: IndustryPageData[] = [
  {
    slug: "education",
    metaTitle: "AI Chatbot for Schools and Coaching Institutes in India",
    metaDescription:
      "A website chatbot for schools and coaching classes in India. It answers fee, batch, and admission questions from your own pages, and saves each enquiry.",
    breadcrumb: "Schools and coaching",
    eyebrow: "Education",
    headline: "A chatbot for school and coaching websites",
    description:
      "Parents ask the same questions after office hours: fees, batch timings, and the next admission date. Put those answers on your site, and the assistant replies from them. A counsellor can take over when someone is ready to enrol.",
    answerTitle: "What it can answer, and what it cannot",
    paragraphs: [
      "Add your fee page, brochure, or a short list of courses. The assistant answers from that content. The dashboard is in English.",
      "It does not connect to a school ERP, a learning app, or a live timetable. If the batch changed, you update the page or the knowledge entry. It will not look the answer up in another system.",
      "Name, phone, and course interest can be saved as a lead, with the chat attached, so the enquiry is not stuck in a personal WhatsApp chat.",
    ],
    cards: [
      { title: "Admission questions", body: "Fees, eligibility, and dates, taken from the pages you add." },
      { title: "After-hours replies", body: "The assistant answers when the office is closed. There is no business-hours timer that switches it off." },
      { title: "A counsellor joins", body: "The chat moves to Needs a person when the visitor asks for someone." },
      { title: "One bot per campus", body: "Plans include more than one chatbot, so a second branch can have its own pages." },
      { title: "WordPress sites", body: "Most school sites on WordPress can use the plugin. No API key." },
      { title: "Not a student portal", body: "It cannot show marks, attendance, or a live class schedule." },
    ],
    steps: [
      { title: "Write the answers you already repeat", body: "Fees, batches, address, and what to bring on day one." },
      { title: "Add them to one chatbot", body: "Paste a page URL or upload the PDF brochure." },
      { title: "Put the widget on the site", body: "WordPress plugin, or one script in the footer." },
      { title: "Call back the serious enquiries", body: "Leads land in the dashboard with the conversation attached." },
    ],
    faq: [
      {
        question: "Is the product available in Hindi?",
        answer: "The site and the dashboard are in English.",
      },
      {
        question: "Can it take admission fees?",
        answer: "No. It answers questions and saves a lead. Payments stay on your existing fee page.",
      },
      {
        question: "Is there a free plan for a small institute?",
        answer: "Yes. The free plan includes one chatbot, 50 conversations a month, and 200 AI replies. Paid plans start at ₹599 a month.",
      },
    ],
    related: ["/enquiry-management", "/integrations/wordpress", "/pricing", "/use-cases"],
  },
  {
    slug: "real-estate",
    metaTitle: "AI Chatbot for Real Estate Websites in India",
    metaDescription:
      "A chatbot for Indian real-estate project sites. It answers from your brochure and price sheet, captures site-visit leads, and hands the chat to a sales person. No portal integration.",
    breadcrumb: "Real estate",
    eyebrow: "Real estate",
    headline: "A chatbot for a real-estate project site",
    description:
      "Buyers ask about price, possession, and the site address before they call. The assistant answers from the brochure and pages you upload, then saves the lead so a sales person can call them back.",
    answerTitle: "A project site, not a property portal",
    paragraphs: [
      "This is for a builder or broker website. You add the project page, the price list you are willing to publish, and the site-visit instructions. The assistant stays on that content.",
      "It does not search 99acres, Magicbricks, or Housing.com, and it does not book a site visit in a calendar. A person does the follow-up from the lead.",
      "It is not legal advice. RERA details should be copied from your own published text, and a buyer with a legal question should be handed to your team.",
    ],
    cards: [
      { title: "Price and configuration", body: "Answer 2BHK and 3BHK questions from the sheet you uploaded, not from a guessed market rate." },
      { title: "Site-visit leads", body: "Name and phone are saved with the chat, so the sales person sees what was already asked." },
      { title: "Handoff to sales", body: "When the buyer asks to talk, the chat is flagged for a person." },
      { title: "One chatbot per project", body: "A second project can have its own brochure and inbox, on a higher plan." },
      { title: "English dashboard", body: "The site and the dashboard are in English." },
      { title: "No listing sync", body: "If a price changes, you edit the knowledge entry. Nothing updates itself from a portal." },
    ],
    steps: [
      { title: "Upload the current brochure", body: "PDF or the project page URL. Remove old price lists." },
      { title: "Set a strict answer style", body: "Knowledge-base-only keeps replies on the document you added." },
      { title: "Add the widget to the project site", body: "One script, or the WordPress plugin." },
      { title: "Work the lead list", body: "Move enquiries from New to Contacted. Export CSV if your CRM is a sheet." },
    ],
    faq: [
      {
        question: "Can it show live availability?",
        answer: "No. It repeats the availability you wrote down. When a unit is sold, update that entry.",
      },
      {
        question: "Will it invent a price?",
        answer:
          "It is told to answer from your content. Still read a few chats after you launch. No assistant is perfect, and a wrong price should be handed to a person.",
      },
      {
        question: "What does it cost?",
        answer: "The free plan is enough to test one project. Starter is ₹599 a month, Professional ₹2,999, Enterprise ₹6,999. Prices are in rupees.",
      },
    ],
    related: ["/enquiry-management", "/ai-chatbot-trained-on-your-data", "/pricing", "/use-cases"],
  },
];

export function getIndustry(slug: string) {
  return INDUSTRIES.find((page) => page.slug === slug) ?? null;
}
