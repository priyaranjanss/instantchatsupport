export type FaqItem = {
  question: string;
  answer: string;
};

export const faqContent = {
  title: "Frequently asked questions",
  items: [
    {
      question: "How quickly do you respond to support requests?",
      answer:
        "We typically respond to support requests within 24 hours on business days. Enterprise customers can ask for priority support on request.",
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
        "WordPress installation is included: each chatbot can download a plugin. Other integrations can be discussed with the team. There is no self-serve API or live store connector in the product today.",
    },
    {
      question: "How do I embed the chat widget on my website?",
      answer:
        "Copy the one-line JavaScript snippet from your chatbot dashboard and paste it into your site before the closing body tag. WordPress users have a dedicated integration path.",
    },
  ] satisfies FaqItem[],
};
