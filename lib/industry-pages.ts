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
  {
    slug: "agencies",
    metaTitle: "AI Chatbot for Web Design Agencies in India",
    metaDescription:
      "Run a separate AI chatbot for each client site from one account. Download a WordPress plugin per chatbot, no API key. Plans in rupees, from ₹599 a month for 3 chatbots.",
    breadcrumb: "Agencies",
    eyebrow: "Agencies and freelancers",
    headline: "An AI chatbot you can add to every client site",
    description:
      "Clients ask for a chatbot as part of a new website. Create one chatbot per client, add that client's pages, and install it with the WordPress plugin or one script. You manage them all from one account.",
    answerTitle: "What an agency gets, and what it does not",
    paragraphs: [
      "Each chatbot has its own knowledge base, greeting, inbox, and leads. The WordPress plugin you download for a chatbot already carries that chatbot's ID, so the client site needs no API key and no settings page.",
      "The number of chatbots depends on the plan: 1 on Free, 3 on Starter at ₹599 a month, 10 on Professional at ₹2,999, and unlimited on Enterprise at ₹6,999. You pay one bill in rupees through Razorpay.",
      "There is no reseller or white-label program, and no separate login for each client. One email signs in to the workspace. You can export a client's leads as CSV and send them on.",
    ],
    cards: [
      { title: "One chatbot per client", body: "Each client gets their own pages, greeting, inbox, and lead list." },
      { title: "Plugin per chatbot", body: "Download the ZIP from Integrations, upload it in WordPress, and activate it. No API key." },
      { title: "Any other site", body: "Wix, Shopify, Webflow, or hand-written HTML take one script tag above the closing body tag." },
      { title: "Leads to hand over", body: "Names and numbers from chats are saved as leads. Export them as CSV for the client." },
      { title: "WooCommerce clients", body: "With the store connection on, a shopper can see their own order after confirming who they are." },
      { title: "No client logins", body: "There are no staff or client accounts. One email runs the workspace." },
    ],
    steps: [
      { title: "Start on the free plan", body: "Build the first client's chatbot and show it to them before you pay." },
      { title: "Add the client's pages", body: "Paste page URLs or upload their brochure and FAQ PDFs." },
      { title: "Install it on the client site", body: "WordPress plugin, or one script for any other builder." },
      { title: "Move up a plan as you add clients", body: "Starter covers 3 chatbots, Professional 10." },
    ],
    faq: [
      {
        question: "Can I resell it under my agency's name?",
        answer: "There is no reseller or white-label program. You can include setup and content updates in your own service fee.",
      },
      {
        question: "Can each client log in to see their chats?",
        answer: "No. One email signs in to the workspace, and there are no separate client logins. You can export a chatbot's leads as CSV.",
      },
      {
        question: "How many client sites can I run?",
        answer: "One chatbot per site. Free has 1, Starter (₹599 a month) has 3, Professional (₹2,999) has 10, and Enterprise (₹6,999) has no chatbot limit.",
      },
    ],
    related: ["/integrations/wordpress", "/integrations", "/pricing", "/use-cases"],
  },
  {
    slug: "clinics",
    metaTitle: "AI Chatbot for Clinic and Hospital Websites in India",
    metaDescription:
      "A website chatbot for clinics in India. It answers timing, doctor, fee, and location questions from your own pages, saves callback requests, and hands the chat to your front desk.",
    breadcrumb: "Clinics",
    eyebrow: "Clinics and hospitals",
    headline: "A chatbot for a clinic website",
    description:
      "Patients ask the same things before they call: OPD timings, which doctor sits on which day, consultation fees, and how to reach you. Put those answers on your site, and the assistant replies from them. Your front desk takes over when someone needs a person.",
    answerTitle: "A front-desk helper, not a medical tool",
    paragraphs: [
      "Add your timings page, doctor list, fee sheet, and directions. The assistant answers from that content. Set the answer style to knowledge-base-only to keep it on what you wrote.",
      "It does not book appointments in a calendar, connect to a hospital system, or look at reports. It does not assess symptoms or give medical advice. When a patient asks about their own health, hand the chat to a person.",
      "Chat messages are sent to an AI model provider to write the replies, as the privacy policy explains. Do not upload patient records to the knowledge base, and ask patients not to share reports in the chat.",
    ],
    cards: [
      { title: "Timings and doctors", body: "OPD hours, doctor days, and holiday closures, taken from the pages you add." },
      { title: "Fees and services", body: "Consultation fees and the services you list. Nothing it was not given." },
      { title: "Callback requests", body: "Name and phone are saved as a lead, with the chat attached, so the desk can call back." },
      { title: "Front desk joins", body: "The patient taps Talk to a person, and your phone keeps ringing until someone replies." },
      { title: "One bot per branch", body: "Paid plans include more than one chatbot, so each branch can have its own timings." },
      { title: "No booking or records", body: "It cannot book a slot, see a report, or read a hospital system." },
    ],
    steps: [
      { title: "Write down what patients ask", body: "Timings, doctors, fees, parking, and what to bring." },
      { title: "Add it to one chatbot", body: "Paste the page URL or upload a short PDF." },
      { title: "Put the widget on the site", body: "WordPress plugin, or one script in the footer." },
      { title: "Read the first week of chats", body: "Fix any wrong answer at its source, and add what was missing." },
    ],
    faq: [
      {
        question: "Can it book appointments?",
        answer: "No. It answers questions and saves a callback request as a lead. Booking stays with your front desk or your existing booking page.",
      },
      {
        question: "Will it give medical advice?",
        answer: "It should not. It answers from the pages you add, and a patient asking about symptoms should be handed to a person. Read a few chats after you launch.",
      },
      {
        question: "What does it cost?",
        answer: "The free plan includes one chatbot, 50 conversations a month, and 200 AI replies. Starter is ₹599 a month, Professional ₹2,999, Enterprise ₹6,999.",
      },
    ],
    related: ["/enquiry-management", "/live-chat", "/pricing", "/use-cases"],
  },
];

export function getIndustry(slug: string) {
  return INDUSTRIES.find((page) => page.slug === slug) ?? null;
}
