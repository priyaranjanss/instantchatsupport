import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/enquiry-management",
  absoluteTitle: true,
  title: "Website Enquiry Management Software | Instant Chat Support",
  description:
    "Answer website enquiries instantly with AI, capture name, email and phone automatically, and track every enquiry from New to Won with the full conversation attached. Priced in INR.",
});

const content: LandingContent = {
  path: "/enquiry-management",
  breadcrumb: "Enquiry management",
  eyebrow: "Enquiry management",
  title: (
    <>
      Answer and track every website enquiry, <span className="text-gradient">automatically</span>
    </>
  ),
  description:
    "An enquiry form collects a name and a message, then the visitor waits. Here the enquiry is answered the moment it is asked, the contact details are saved as a lead, and you follow it up from one list.",
  answer: {
    title: "What is an enquiry management system?",
    paragraphs: [
      "An enquiry management system collects the questions prospects send you (from your website, calls, or campaigns), records who asked and what they wanted, and tracks each one until it becomes a customer or is closed. Without one, enquiries sit in an email inbox and the slowest replies are lost to faster competitors.",
      "Instant Chat Support handles the website side of that. The chat widget answers the enquiry straight away from your own content: fees, prices, availability, policies. Names, emails, phone numbers, and company names mentioned in the chat are saved as a lead automatically, linked to the full conversation.",
      "Your team then works the list: move each enquiry from New to Contacted, Qualified, Won, or Lost, add notes, filter by status, and export to CSV for your CRM or spreadsheet.",
    ],
  },
  cards: {
    eyebrow: "How it works",
    title: "From first question to follow-up",
    items: [
      { title: "Instant first reply", body: "Enquiries get an answer at once, even at night or on Sundays, from the content you trained the assistant on." },
      { title: "Automatic contact capture", body: "The AI picks out names, emails, phone numbers, and companies from the chat and saves them as a lead." },
      { title: "Pre-chat form", body: "Ask for a name and email before the chat starts when you want every enquiry identified." },
      { title: "Status pipeline", body: "Track each enquiry as New, Contacted, Qualified, Negotiating, Won, or Lost, with notes and tags." },
      { title: "Full conversation", body: "Open any lead to read exactly what the visitor asked, so your call starts with context." },
      { title: "CSV export", body: "Download your enquiries with filters applied, ready for a spreadsheet or CRM import." },
    ],
  },
  table: {
    eyebrow: "Compared",
    title: "Enquiry form vs. chat-based enquiry handling",
    columns: ["", "Website enquiry form", "Instant Chat Support"],
    rows: [
      ["Time to first reply", "Hours or days", "Seconds, from your own content"],
      ["Visitor's question answered", "Only after someone reads it", "Usually during the visit"],
      ["Contact details", "Only what the form asks", "Captured from the conversation automatically"],
      ["Follow-up tracking", "Email inbox or spreadsheet", "Status pipeline with notes"],
      ["Context for your team", "One message", "The full conversation"],
    ],
  },
  steps: {
    title: "Start capturing enquiries in four steps",
    items: [
      { title: "Create a free account", body: "The free plan includes one chatbot and a monthly lead allowance." },
      { title: "Add your answers", body: "Upload brochures, fee lists, or FAQs, or import your existing web pages." },
      { title: "Put the chat on your site", body: "One script tag on any site, or the plugin on WordPress." },
      { title: "Work the leads list", body: "Filter new enquiries each morning, update their status, and export when needed." },
    ],
  },
  faq: {
    title: "Enquiry management questions",
    items: [
      {
        question: "Is there free enquiry management software?",
        answer:
          "You can start free. The free plan includes one chatbot and a monthly allowance of conversations and leads. Paid plans in INR raise those limits.",
      },
      {
        question: "Which businesses use chat for enquiries?",
        answer:
          "Any business where people ask questions before they buy or book: coaching institutes and schools, clinics, real estate, travel agents, service businesses, and online stores.",
      },
      {
        question: "Can it replace my website enquiry form?",
        answer:
          "It can sit alongside it or replace it. The chat answers questions a form can't, and with the pre-chat form turned on it still collects a name and email before the conversation starts.",
      },
      {
        question: "How do I get my enquiries into my CRM?",
        answer:
          "Export leads as CSV from the leads page, with your filters applied, and import the file into your CRM or spreadsheet.",
      },
    ],
  },
  related: pickLinks("/live-chat", "/customer-support-software", "/ai-chatbot-trained-on-your-data"),
};

export default function EnquiryManagementPage() {
  return <LandingPage content={content} />;
}
