export type ContactFaq = {
  id?: string;
  question: string;
  answer: string;
};

/** Public contact page content — not tied to super-admin settings. */
export const contactPageContent = {
  heroTitle: "We're Here to Help",
  heroDescription:
    "Have a question, need support, or want to explore what the platform can do for your business? Reach out — we typically respond within 24 hours.",
  email: "support@example.com",
  phone: "+1 (555) 123-4567",
  address: "123 Business Street, City, Country",
  faqTitle: "Frequently Asked Questions",
  faqDescription: "Quick answers to the questions we hear most.",
  faqs: [
    {
      question: "How quickly do you respond to support requests?",
      answer:
        "We typically respond to all support requests within 24 hours on business days. Enterprise customers benefit from priority response SLAs.",
    },
    {
      question: "Is there a free trial available?",
      answer:
        "Yes — you can start a free trial without a credit card. The trial gives you full access to the platform so you can explore all features before committing.",
    },
    {
      question: "Can I change my plan after signing up?",
      answer:
        "Absolutely. You can upgrade or downgrade your plan at any time from the billing settings in your dashboard. All your data carries over seamlessly.",
    },
    {
      question: "Do you offer support for custom integrations?",
      answer:
        "Yes. Enterprise customers can discuss custom integration requirements with our team. We support WooCommerce, Shopify, WordPress, and custom API setups.",
    },
    {
      question: "How do I embed the chat widget on my website?",
      answer:
        "Copy the one-line JavaScript snippet from your chatbot dashboard and paste it into your site before the closing body tag. WordPress and Shopify users have dedicated integration paths.",
    },
  ] satisfies ContactFaq[],
};
