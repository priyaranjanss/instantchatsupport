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
        "The chat goes to your inbox and your phone rings. Customers can also tap \"Talk to a person\" at any time. You see a short summary, reply, and can save your reply as the bot's answer for next time.",
    },
    {
      question: "How do I add the chat widget to my website?",
      answer:
        "Copy the one-line script from your chatbot's settings and paste it before the closing </body> tag. On WordPress, download the ready-made plugin for that chatbot and activate it instead.",
    },
    {
      question: "Which language is the product in?",
      answer: "The site and the dashboard are in English.",
    },
    {
      question: "Is there a free plan or a free trial?",
      answer:
        "Yes. A new account can start a 14-day free trial with no card required, and there is a free plan with one chatbot.",
    },
    {
      question: "Can I change my plan after signing up?",
      answer:
        "Yes. Upgrade, downgrade, or cancel from settings. If you cancel today, the unused days are refunded. You can download all your data at any time.",
    },
    {
      question: "How quickly do you respond to support requests?",
      answer:
        "Submit a ticket from the Help page or email us. If we have published a support promise, it lists our reply hours in IST.",
    },
    {
      question: "Does it work on WooCommerce, and can it see orders?",
      answer:
        "Yes. The WordPress plugin runs on a WooCommerce site. Connect the store and the chatbot searches your products and shows a customer their own order once they confirm who they are. A Shopify store can use the script tag, without the order look-up.",
    },
    {
      question: "Do you have WhatsApp?",
      answer:
        "No. This is a website chat widget. If customers reach you on WhatsApp, you need a WhatsApp product as well.",
    },
    {
      question: "Where is the product hosted?",
      answer:
        "The app runs in Mumbai, and account data is stored in Mumbai. Chat replies are generated through OpenRouter, which is not an India-only service.",
    },
    {
      question: "Do you offer custom integrations?",
      answer:
        "The WordPress plugin and the WooCommerce connection are included. There is no self-serve API today. Other work can be discussed from the contact page.",
    },
  ] satisfies FaqItem[],
};

/** Questions specific to paying in India. Shown on the pricing page. */
export const billingFaq: FaqItem[] = [
  {
    question: "Can I cancel and get my money back?",
    answer:
      "Yes. Cancel in one click from settings. If you end the plan today, the unused days are refunded to the card or UPI you paid with, usually within 5 to 7 working days, with a GST credit note.",
  },
  {
    question: "Are prices in rupees?",
    answer:
      "Yes. Every plan is listed and charged in Indian rupees through Razorpay. You pay the price shown. If you add a GSTIN, the invoice splits GST out of that amount.",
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
      "A chat counts once the visitor writes a message, so people who open the chat and leave are free. Greetings like \"hi\" or \"thanks\" do not use an AI reply. The table above lists each plan's monthly limits.",
  },
  {
    question: "What happens if I reach my plan's limit?",
    answer:
      "Nothing breaks. You get an email at 80% and 100%, and after that new chats come to you instead of the AI, so no customer sees an error. Usage resets on the 1st of each month, or upgrade any time.",
  },
];
