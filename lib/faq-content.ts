export type FaqItem = {
  question: string;
  answer: string;
};

export const faqContent = {
  title: "Frequently asked questions",
  items: [
    {
      question: "What can I train the chatbot on?",
      answer:
        "Upload PDFs or text files, import a web page by URL, or write knowledge entries by hand. Content is split into chunks and indexed automatically, and the assistant answers from it using keyword and semantic search together.",
    },
    {
      question: "Do I need my own OpenAI or Gemini API key?",
      answer:
        "No. The AI models are run by the platform, so there is no API key to buy, paste, or monitor. AI usage is covered by your plan's monthly limits.",
    },
    {
      question: "What happens when the AI can't answer?",
      answer:
        "A person can take over. Conversations land in your inbox, where you can reply directly and turn the AI off for that conversation. Visitors can also open a ticket from the widget and track it later.",
    },
    {
      question: "How do I add the chat widget to my website?",
      answer:
        "Copy the one-line script from your chatbot's settings and paste it before the closing </body> tag. On WordPress, download the ready-made plugin for that chatbot and activate it instead.",
    },
    {
      question: "Which languages does the chatbot reply in?",
      answer:
        "The assistant can reply in the visitor's language when the AI model supports it. There is no separate translation setting, and the dashboard itself is in English.",
    },
    {
      question: "Is there a free plan or a free trial?",
      answer:
        "Yes. A new account can start a 14-day free trial with no card required, and there is a free plan with one chatbot.",
    },
    {
      question: "Can I change my plan after signing up?",
      answer:
        "Yes. Upgrade, downgrade, or cancel from the billing settings in your dashboard. Your chatbots, conversations, and leads stay where they are.",
    },
    {
      question: "How quickly do you respond to support requests?",
      answer:
        "We usually reply within 24 hours on business days. Enterprise customers can ask for priority support on request.",
    },
    {
      question: "Do you offer custom integrations?",
      answer:
        "WordPress installation is included: each chatbot can download a plugin. Other integrations can be discussed with the team. There is no self-serve API or live store connector in the product today.",
    },
  ] satisfies FaqItem[],
};

/** Questions specific to paying in India. Shown on the pricing page. */
export const billingFaq: FaqItem[] = [
  {
    question: "Are prices in rupees?",
    answer:
      "Yes. Every plan is priced and charged in Indian rupees (INR). GST applies as described in the terms of service, and your invoice shows the tax.",
  },
  {
    question: "Can I get a GST invoice and claim input tax credit?",
    answer:
      "Add your GSTIN in billing details and each invoice shows the GST breakup: CGST and SGST for buyers in our state, IGST for buyers in other states. You can download every invoice from the Invoices page in your dashboard.",
  },
  {
    question: "How do I pay?",
    answer:
      "Checkout runs through Razorpay, so you can use the methods Razorpay offers you, such as UPI, cards, and netbanking.",
  },
  {
    question: "What counts as a conversation?",
    answer:
      "Each chat a visitor starts with your chatbot counts as one conversation, however many messages it has, up to your plan's per-conversation message limit. The pricing table lists each plan's monthly conversation, AI response, and lead limits.",
  },
  {
    question: "What happens if I reach my plan's limit?",
    answer:
      "Limits are enforced per month, and you can see your usage on the Limits page in your dashboard. Upgrade at any time to raise them. Usage counts reset on the 1st of each calendar month.",
  },
];
