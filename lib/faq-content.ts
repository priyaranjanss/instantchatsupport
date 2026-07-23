export type FaqItem = {
  question: string;
  answer: string;
};

export const faqContent = {
  title: "Frequently asked questions",
  email: "support@example.com",
  items: [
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
        "Yes. Enterprise customers can discuss custom integration requirements with our team. We support WooCommerce, WordPress, and custom API setups.",
    },
    {
      question: "How do I embed the chat widget on my website?",
      answer:
        "Copy the one-line JavaScript snippet from your chatbot dashboard and paste it into your site before the closing body tag. WordPress users have a dedicated integration path.",
    },
  ] satisfies FaqItem[],
};
