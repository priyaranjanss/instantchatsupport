/**
 * Competitor facts for public comparison pages.
 * Prices are copied from each vendor's own pricing page on the date in `checked`.
 * Do not invent a figure. If a page shows a promotion, say so.
 */

export const PRICE_CHECK = {
  recent: "3 December 2026",
  earlier: "28 November 2026",
} as const;

export type CompetitorRow = {
  name: string;
  currency: string;
  free: string;
  entry: string;
  note: string;
  source: string;
  /** When this row was last read from the vendor's page. */
  checked: string;
};

export const COMPETITORS: CompetitorRow[] = [
  {
    name: "Tidio",
    currency: "USD",
    free: "Yes. 50 team conversations and 100 Flows visitors renew monthly. 50 Lyro AI conversations are one-time and do not renew.",
    entry:
      "With Lyro AI: Starter $39/month or $390/year (the annual toggle shows about $33/month). Growth from $75/month or $750/year for 100 conversations. Plus from $300/month.",
    note: "Lyro and your team share one conversation limit on the AI plans. WhatsApp and social inboxes are included. Billed in US dollars.",
    source: "https://www.tidio.com/pricing/",
    checked: PRICE_CHECK.recent,
  },
  {
    name: "Intercom (Fin)",
    currency: "USD",
    free: "No free plan. A trial is offered.",
    entry:
      "On 3 December 2026 the pricing page showed Essential at $29/seat/month, crossed to $19 for new customers on annual billing, Advanced at $85, and Expert at $132. Fin is $0.99 per outcome on top.",
    note: "The seat price and the AI outcome price are separate. Promotional seat prices change. Confirm the figure at checkout.",
    source: "https://www.intercom.com/pricing",
    checked: PRICE_CHECK.recent,
  },
  {
    name: "Freshchat",
    currency: "USD",
    free: "Yes, up to 10 agents. Freddy AI Agent is not on the free plan.",
    entry:
      "Growth $19, Pro $49, Enterprise $79 per agent per month, billed annually. Freddy AI Agent is $49 per 100 sessions.",
    note: "The public pricing page lists US dollars and says offline payments follow USD pricing. Paid plans include 500 Freddy sessions once per account. WhatsApp is on paid plans.",
    source: "https://www.freshworks.com/live-chat-software/pricing/",
    checked: PRICE_CHECK.recent,
  },
  {
    name: "Crisp",
    currency: "USD",
    free: "Yes. 2 seats, and no Hugo AI credits.",
    entry: "Mini $45/month (4 seats, $5 of AI credit). Essentials $95 (10 seats, $25). Plus $295 (20+ seats, $75).",
    note: "When the included AI credit runs out, Hugo stops unless pay-as-you-go is turned on. Billed in US dollars. Read again on 27 December 2026.",
    source: "https://crisp.chat/en/pricing/",
    checked: "27 December 2026",
  },
  {
    name: "Wati",
    currency: "USD on the page we opened; INR has been shown to visitors in India",
    free: "7-day trial. No free plan was listed.",
    entry:
      "On 3 December 2026 the public page listed Growth at $59, Pro at $119, and Business at $279 per month, billed annually. An India view on 21 November 2026 showed rupee prices instead (Growth ₹2,699/month on quarterly billing).",
    note: "WhatsApp Business API product. Template and session message charges are extra. The currency on the page depends on where you open it. Confirm it before you pay.",
    source: "https://www.wati.io/pricing/",
    checked: PRICE_CHECK.recent,
  },
  {
    name: "Zoho SalesIQ",
    currency: "USD on the page we opened; the page also offers INR",
    free: "Yes. 3 operators and 100 operator chats a month. No chatbot is listed on the free plan.",
    entry:
      "Basic $7, Professional $12.75, Enterprise $20 per operator per month, billed annually, plus local taxes. Answer Bot, the generative AI bot that answers from your articles, is listed on Enterprise.",
    note: "Priced per operator. Basic includes 1 chatbot, Professional 5, Enterprise 10. WhatsApp and social channels start on Basic. Read on 14 December 2026.",
    source: "https://www.zoho.com/salesiq/pricing.html",
    checked: "14 December 2026",
  },
  {
    name: "Chatbase",
    currency: "USD",
    free: "No free plan; 7-day trial",
    entry:
      "Hobby $40/month (700 message credits, 1 agent), Basic $150 (4,000 credits), Business $500 (15,000 credits). The page offers 20% off on yearly billing.",
    note: "The shared inbox and ticketing start on Basic. Removing the Chatbase branding is a $99/month add-on. Read on 22 December 2026.",
    source: "https://www.chatbase.com/pricing",
    checked: "22 December 2026",
  },
  {
    name: "Botpress",
    currency: "USD",
    free: "Yes, about 100 conversations",
    entry: "Plus $150/month; Team $750",
    note: "A developer-oriented bot builder. Last read on 28 November 2026.",
    source: "https://botpress.com/pricing",
    checked: PRICE_CHECK.earlier,
  },
  {
    name: "SiteGPT",
    currency: "USD",
    free: "No free plan",
    entry: "$39–259/month on annual billing",
    note: "WhatsApp is a paid add-on. Last read on 28 November 2026.",
    source: "https://sitegpt.ai/pricing",
    checked: PRICE_CHECK.earlier,
  },
  {
    name: "CustomGPT",
    currency: "USD",
    free: "No free plan; 7-day trial with a card",
    entry: "$99/month; $499/month",
    note: "The trial asks for a card. Last read on 28 November 2026.",
    source: "https://customgpt.ai/pricing/",
    checked: PRICE_CHECK.earlier,
  },
];

export type AlternativePageData = {
  slug: string;
  name: string;
  /** Primary search phrase, used once in the title and H1. */
  keyword: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  headline: string;
  description: string;
  answerTitle: string;
  paragraphs: string[];
  cards: { title: string; body: string }[];
  columns: [string, string, string];
  rows: [string, string, string][];
  stayIf: { title: string; body: string }[];
  faq: { question: string; answer: string }[];
  related: string[];
  /** One paragraph. Not a slogan. */
  verdict: string;
  /** Date this page's facts were last checked. Defaults to PRICE_CHECK.recent. */
  lastVerified?: string;
};

export const ALTERNATIVES: AlternativePageData[] = [
  {
    slug: "tidio",
    name: "Tidio",
    keyword: "Tidio alternative in India",
    metaTitle: "Tidio Alternative in India | Instant Chat Support",
    metaDescription:
      "A Tidio alternative for Indian shops: an AI chatbot trained on your site, human handoff, a free plan, and monthly prices in rupees. Tidio prices checked 3 December 2026.",
    eyebrow: "Tidio alternative",
    headline: "A Tidio alternative in India, billed in rupees",
    description:
      "Tidio is a capable live-chat tool with Lyro AI, WhatsApp, and social inboxes. It bills in US dollars, and the free plan's AI allowance does not renew. Instant Chat Support is a website chatbot with a free plan and flat monthly prices in INR.",
    answerTitle: "What to compare before you leave Tidio",
    paragraphs: [
      "Tidio's public pricing page, read on 3 December 2026, bills in US dollars. With Lyro AI, Starter is $39 a month or $390 a year, and Growth starts at $75 a month for 100 conversations. The free plan includes 50 team conversations that renew, plus 50 Lyro conversations that do not.",
      "That is a good fit if you want WhatsApp, Instagram, and Messenger in the same inbox. Instant Chat Support does not have those channels. It puts an AI chatbot on your website, answers from the pages and files you add, and lets a person take over from one inbox.",
      "Our prices are a free plan and flat monthly amounts in rupees, shown on the pricing page. AI replies count against the plan limits. There is no separate per-resolution charge.",
    ],
    cards: [
      { title: "Answers from your content", body: "Add pages, PDFs, or short answers. The assistant uses those, not a general guess about your shop." },
      { title: "A person can take over", body: "When a visitor asks for someone, the chat sits in Needs a person until an agent takes it." },
      { title: "Rupee billing", body: "Checkout is Razorpay. You are not paying a dollar plan on an Indian card." },
      { title: "WordPress install", body: "Upload one plugin on a WordPress site. On a WooCommerce store it can also show a shopper their own order." },
      { title: "No WhatsApp", body: "If WhatsApp is the channel you need, stay with a tool that has it. We only do website chat." },
    ],
    columns: ["", "Tidio", "Instant Chat Support"],
    rows: [
      ["Billing", "US dollars", "Indian rupees, via Razorpay"],
      ["Free AI", "50 Lyro conversations, once", "Free plan renews: 50 conversations and 200 AI replies a month"],
      ["Paid AI", "Shared conversation quota, from $39/month with Lyro", "Included in the plan limits. See the pricing page for the rupee amount."],
      ["Channels", "Website, email, WhatsApp, Instagram, Messenger", "Website widget and WordPress plugin only"],
      ["Human handoff", "Yes", "Yes, from the shared inbox"],
      ["Store orders", "Shopify actions on Growth", "WooCommerce order lookup after the shopper confirms who they are. Not on Shopify."],
    ],
    stayIf: [
      { title: "You need WhatsApp or Instagram", body: "Tidio connects those inboxes. We do not. Do not switch if that is how customers reach you." },
      { title: "You want Shopify actions", body: "Tidio Growth lists native Shopify actions. We only look up orders on WooCommerce, not on Shopify." },
      { title: "Your team is already trained on Tidio", body: "Moving inboxes has a cost. Switch only if dollar billing or the one-time AI allowance is the problem." },
    ],
    faq: [
      {
        question: "Is Instant Chat Support a full Tidio replacement?",
        answer:
          "For website chat, yes: AI answers, a shared inbox, leads, and tickets. It is not a replacement for Tidio's WhatsApp, Instagram, or Messenger channels.",
      },
      {
        question: "How much does Tidio cost in India?",
        answer:
          "Tidio lists prices in US dollars. On 3 December 2026, Starter with Lyro was $39 a month or $390 a year, and Growth started at $75 a month. An Indian card usually pays forex charges on top. Check tidio.com/pricing before you buy.",
      },
      {
        question: "Does the free plan include AI every month?",
        answer:
          "On Instant Chat Support, the free plan includes 200 AI replies a month and the allowance renews. On Tidio's free plan, the 50 Lyro conversations are a one-time allowance.",
      },
    ],
    related: ["/chatbot-cost-in-india", "/pricing", "/live-chat", "/integrations/wordpress"],
    verdict:
      "Choose Tidio if you need WhatsApp, Instagram, or Messenger in the same inbox. Choose Instant Chat Support if the questions arrive on your website and you want a free plan with renewing AI replies, billed in rupees, with no separate AI meter. Checked against Tidio's pricing page on 3 December 2026.",
  },
  {
    slug: "intercom",
    name: "Intercom",
    keyword: "Intercom alternative in India",
    metaTitle: "Intercom Alternative in India | Instant Chat Support",
    metaDescription:
      "An Intercom alternative for small Indian teams: one monthly price in rupees, AI included in the plan, and human handoff. Intercom seat and Fin prices checked 3 December 2026.",
    eyebrow: "Intercom alternative",
    headline: "An Intercom alternative in India for small teams",
    description:
      "Intercom with Fin is built for larger support teams. You pay per seat, in dollars, and Fin adds $0.99 per outcome. Instant Chat Support is a simpler website chatbot with a free plan and a flat monthly price in INR.",
    answerTitle: "Seat price is not the whole Intercom bill",
    paragraphs: [
      "Intercom's pricing page, read on 3 December 2026, showed Essential at $29 per seat per month, with a new-customer annual offer of $19, Advanced at $85, and Expert at $132. Fin AI Agent is $0.99 per outcome on every plan. There is no free plan.",
      "That product has workflows, multiple inboxes, and a deep help center. A two-person shop in India rarely needs that, and the dollar invoice plus per-outcome AI makes the monthly bill hard to predict.",
      "Instant Chat Support charges one plan price in rupees. The current figures are on the pricing page. You pay the price shown through Razorpay.",
    ],
    cards: [
      { title: "One price, not per seat", body: "The plan covers the workspace. You are not adding a seat fee for each person who opens the inbox." },
      { title: "AI inside the plan", body: "Replies count against a monthly limit. There is no $0.99 charge each time the assistant resolves a chat." },
      { title: "Your own answers", body: "Train it on your shipping page, price list, or PDFs. It does not browse the open web for you." },
      { title: "Handoff is included", body: "An agent takes over in the same thread and can hand the chat back to the AI." },
      { title: "Less to configure", body: "Add content, paste one script or install the WordPress plugin, and the widget is on the site." },
      { title: "What we do not have", body: "No Fin procedures, no Salesforce, no multi-inbox routing, and no WhatsApp." },
    ],
    columns: ["", "Intercom + Fin", "Instant Chat Support"],
    rows: [
      ["Billing", "USD, per seat, plus $0.99 per Fin outcome", "INR, one monthly plan, AI inside the limits"],
      ["Free plan", "No", "Yes, one chatbot"],
      ["Best fit", "Larger support teams", "A small team answering website questions"],
      ["Human handoff", "Yes", "Yes"],
      ["GST invoice", "A foreign invoice", "Indian invoice when you add a GSTIN"],
      ["Setup", "Channels, workflows, and seats", "Content, then one script or a plugin"],
    ],
    stayIf: [
      { title: "You already run Intercom workflows", body: "Fin procedures, round-robin, and several inboxes are not in this product." },
      { title: "You need a sales bot that qualifies leads the Intercom way", body: "We capture a lead from the chat. We do not run Intercom's qualification pricing." },
      { title: "Your team is bigger than a handful of people", body: "Per-seat tools start to make sense when many agents need assignment rules. We are aimed at small teams." },
    ],
    faq: [
      {
        question: "Is Fin cheaper than a flat plan?",
        answer:
          "It depends on volume. Fin is $0.99 per outcome, on top of the seat price, as listed on 3 December 2026. A flat plan is easier to budget when most questions are repeats from your own pages.",
      },
      {
        question: "Can I move Intercom conversations here?",
        answer: "There is no Intercom import. You would add your help content again and start new chats on the website widget.",
      },
      {
        question: "Do you charge per agent?",
        answer: "No. Each plan has a monthly price in rupees and limits on chatbots, conversations, AI replies, and leads.",
      },
    ],
    related: ["/pricing", "/customer-support-software", "/chatbot-cost-in-india", "/features"],
    verdict:
      "Stay on Intercom if you already run Fin workflows, several inboxes, or a larger support team. Move the website widget to Instant Chat Support if you want one monthly rupee price and AI replies inside that price, instead of a per-seat fee plus $0.99 per Fin outcome. Seat prices on Intercom's page included a new-customer discount on 3 December 2026, so confirm them before you buy.",
  },
  {
    slug: "freshchat",
    name: "Freshchat",
    keyword: "Freshchat alternative in India",
    metaTitle: "Freshchat Alternative in India | Instant Chat Support",
    metaDescription:
      "A Freshchat alternative for Indian small businesses: website AI chat, human handoff, and a flat rupee plan. Freshchat's public prices checked 3 December 2026.",
    eyebrow: "Freshchat alternative",
    headline: "A Freshchat alternative in India with AI in the plan",
    description:
      "Freshchat has a free agent plan and bills paid plans per agent. Freddy, its AI agent, is a separate session pack. Instant Chat Support includes AI replies in a flat monthly price in rupees, for website chat only.",
    answerTitle: "Freshchat's free plan is not an AI plan",
    paragraphs: [
      "Freshworks' pricing page, read on 3 December 2026, lists a free Freshchat plan for up to 10 agents. Freddy AI Agent is not on that plan. Growth is $19 per agent per month billed annually, Pro is $49, and Enterprise is $79. Freddy sessions are $49 per 100, after 500 sessions once per paid account.",
      "The same page lists prices in US dollars and says offline payments follow USD pricing. WhatsApp and other messengers are on the paid plans.",
      "If your customers write on your website, a flat rupee plan is simpler. The current prices are on the pricing page. We do not offer WhatsApp.",
    ],
    cards: [
      { title: "AI on the free plan", body: "One chatbot, 50 conversations, and 200 AI replies a month. The allowance renews." },
      { title: "No per-agent fee", body: "Plans are priced per workspace, with limits on chatbots, conversations, and AI replies. There is one login per workspace, not separate staff seats." },
      { title: "Your pages, not a blank bot", body: "Import a URL or upload a PDF. Answers stay on that content." },
      { title: "Tickets from the chat", body: "A visitor can open a ticket and track it with an access code." },
      { title: "Install on WordPress", body: "The plugin works on a WooCommerce site and can show a shopper their own order after they confirm who they are." },
      { title: "No omnichannel inbox", body: "Freshchat connects email, WhatsApp, and social apps. This product is the website widget." },
    ],
    columns: ["", "Freshchat", "Instant Chat Support"],
    rows: [
      ["Public list price", "USD per agent, from $19/month annually", "INR per workspace. Current prices are on the pricing page."],
      ["Free plan", "Up to 10 agents, no Freddy", "1 chatbot, AI replies included"],
      ["AI billing", "$49 per 100 Freddy sessions", "Included up to the plan's monthly AI limit"],
      ["WhatsApp", "On paid plans", "Not available"],
      ["Human handoff", "Yes", "Yes"],
      ["Website install", "Chat widget", "Script tag or WordPress plugin"],
    ],
    stayIf: [
      { title: "You need WhatsApp inside Freshworks", body: "Freshchat's paid plans include WhatsApp and other messengers. We do not." },
      { title: "You want many free agent seats and no AI", body: "The free Freshchat plan is a better human-only inbox for a large team." },
      { title: "You already pay for Freshdesk", body: "Staying in one Freshworks account can matter more than the chat price." },
    ],
    faq: [
      {
        question: "Does Freshchat bill in rupees?",
        answer:
          "The public pricing page we read on 3 December 2026 showed US dollars, and its FAQ says offline payments follow USD pricing. Check the currency at your own checkout. Our plans are listed and charged in INR.",
      },
      {
        question: "Is Freddy included in Freshchat's price?",
        answer:
          "Not fully. Paid plans include 500 Freddy sessions once per account. After that, Freshworks lists $49 per 100 sessions.",
      },
      {
        question: "Can this replace Freshchat on my website?",
        answer:
          "For the website widget, yes. For WhatsApp and a shared social inbox, no.",
      },
    ],
    related: ["/pricing", "/live-chat", "/chatbot-cost-in-india", "/integrations/wordpress"],
    verdict:
      "Keep Freshchat if you want WhatsApp inside Freshworks, or a free inbox for many agents and no AI. Use Instant Chat Support when you want AI replies on the website inside a flat rupee plan, including on the free plan. Freshchat's public page listed US dollars on 3 December 2026.",
  },
  {
    slug: "zoho-salesiq",
    lastVerified: "14 December 2026",
    name: "Zoho SalesIQ",
    keyword: "Zoho SalesIQ alternative in India",
    metaTitle: "Zoho SalesIQ Alternative in India | Instant Chat Support",
    metaDescription:
      "A Zoho SalesIQ alternative for small Indian businesses: an AI chatbot that answers from your own pages on every plan, with no per-operator fee. SalesIQ prices checked 14 December 2026.",
    eyebrow: "Zoho SalesIQ alternative",
    headline: "A Zoho SalesIQ alternative with AI answers on every plan",
    description:
      "Zoho SalesIQ is a full live-chat suite priced per operator, and its generative Answer Bot is listed on the Enterprise plan. Instant Chat Support is a smaller tool: a website chatbot that answers from your pages on every plan, including the free one, at a flat monthly price in rupees.",
    answerTitle: "Where SalesIQ puts its AI",
    paragraphs: [
      "Zoho's SalesIQ pricing page, read on 14 December 2026, listed Basic at $7, Professional at $12.75, and Enterprise at $20 per operator per month, billed annually, with local taxes on top. The free plan has 3 operators and 100 operator chats a month, and lists no chatbot.",
      "On that page, Answer Bot, the generative AI bot that answers from your articles, and training a bot from your web pages are listed under Enterprise. Basic includes 1 chatbot built with Zoho's codeless or programmable builder.",
      "If you already run Zoho CRM or Zoho One, SalesIQ fits into that account, and it covers WhatsApp, Instagram, calls, and visitor tracking. If you want website answers from your own pages without a per-operator price, a flat rupee plan is simpler. We do not offer WhatsApp.",
    ],
    cards: [
      { title: "AI on the free plan", body: "One chatbot, 50 conversations, and 200 AI replies a month, answered from the pages you add." },
      { title: "No per-operator price", body: "Plans are priced per workspace, with limits on chatbots, conversations, and AI replies." },
      { title: "Train it on your pages", body: "Paste a URL or upload a PDF on any plan. Answers stay on that content." },
      { title: "A person can take over", body: "The visitor taps Talk to a person, and the chat waits in the inbox for you." },
      { title: "WordPress plugin, no API key", body: "Download the plugin for a chatbot and activate it. Other sites take one script." },
      { title: "Not a Zoho suite", body: "No Zoho CRM sync, visitor tracking, calls, or WhatsApp. Leads export as CSV." },
    ],
    columns: ["", "Zoho SalesIQ", "Instant Chat Support"],
    rows: [
      ["Public list price", "USD per operator, from $7/month billed annually, plus taxes", "INR per workspace. Current prices are on the pricing page."],
      ["Free plan", "3 operators, 100 operator chats a month, no chatbot listed", "1 chatbot, 50 conversations and 200 AI replies a month"],
      ["AI that answers from your pages", "Answer Bot and web-page training listed on Enterprise", "Included on every plan"],
      ["WhatsApp and social", "From Basic", "Not available"],
      ["Human handoff", "Yes", "Yes"],
      ["CRM", "Zoho CRM in the same account", "No CRM sync. Leads export as CSV."],
    ],
    stayIf: [
      { title: "You run Zoho CRM or Zoho One", body: "SalesIQ works inside that account. Leaving the suite has a cost." },
      { title: "You need WhatsApp, calls, or visitor tracking", body: "SalesIQ has those. We only do website chat." },
      { title: "You have many operators and no need for AI", body: "SalesIQ's free plan gives 3 operators for human chat." },
    ],
    faq: [
      {
        question: "Does Zoho SalesIQ bill in rupees?",
        answer:
          "The pricing page we opened on 14 December 2026 showed US dollars and offered INR in its currency menu. Check the currency and GST at your own checkout. Our plans are listed and charged in INR.",
      },
      {
        question: "Which Zoho SalesIQ plan has the AI Answer Bot?",
        answer:
          "On 14 December 2026, Zoho's pricing page listed Answer Bot and training a bot from web pages under Enterprise, at $20 per operator per month billed annually.",
      },
      {
        question: "Can this replace SalesIQ on my website?",
        answer:
          "For the website chat widget with AI answers and a person taking over, yes. For WhatsApp, calls, visitor tracking, or Zoho CRM sync, no.",
      },
    ],
    related: ["/pricing", "/chatbot-cost-in-india", "/live-chat", "/integrations/wordpress"],
    verdict:
      "Keep Zoho SalesIQ if you live in Zoho CRM or need WhatsApp, calls, and visitor tracking. Use Instant Chat Support if you want a website chatbot that answers from your pages on every plan, priced per workspace in rupees. Checked against Zoho's pricing page on 14 December 2026.",
  },
  {
    slug: "chatbase",
    lastVerified: "22 December 2026",
    name: "Chatbase",
    keyword: "Chatbase alternative in India",
    metaTitle: "Chatbase Alternative in India | Instant Chat Support",
    metaDescription:
      "A Chatbase alternative for Indian websites: an AI chatbot trained on your pages, a free plan, a shared inbox where a person takes over, and monthly prices in rupees. Chatbase prices checked 22 December 2026.",
    eyebrow: "Chatbase alternative",
    headline: "A Chatbase alternative with a free plan and rupee billing",
    description:
      "Chatbase builds AI agents trained on your data, with many integrations and actions. It bills in US dollars from $40 a month and has no free plan. Instant Chat Support is a website chatbot with a free plan, a shared inbox on every plan, and flat monthly prices in INR.",
    answerTitle: "What to compare before you pick Chatbase",
    paragraphs: [
      "Chatbase's pricing page, read on 22 December 2026, listed Hobby at $40 a month with 700 message credits and one agent, Basic at $150 with 4,000 credits, and Business at $500 with 15,000 credits. The page offers 20% off on yearly billing. There is a 7-day trial and no free plan.",
      "On that page, the shared inbox and ticketing, where a person answers the chat, start on Basic. Removing the Powered by Chatbase line is a $99 a month add-on, and extra credits cost $40 per 1,000. One reply can use more than one credit when actions run.",
      "Chatbase is strong if you want AI actions, voice, and integrations such as Zendesk, HubSpot, or Salesforce. Instant Chat Support is smaller. It answers website visitors from the pages and files you add, lets a person take over from one inbox on every plan, and bills a flat amount in rupees. We do not offer WhatsApp or voice.",
    ],
    cards: [
      { title: "A free plan that renews", body: "One chatbot, 50 conversations, and 200 AI replies a month, answered from the pages you add." },
      { title: "A person can take over", body: "The shared inbox is on every plan, including Free. The visitor taps Talk to a person and the chat waits for you." },
      { title: "Rupee billing", body: "Plans are listed and charged in INR through Razorpay, so an Indian card pays no dollar conversion." },
      { title: "WordPress plugin, no API key", body: "Download the plugin for a chatbot and activate it. On WooCommerce it can show a shopper their own order." },
      { title: "No voice or WhatsApp", body: "If you need phone calls, WhatsApp, or CRM actions, Chatbase covers more of that than we do." },
    ],
    columns: ["", "Chatbase", "Instant Chat Support"],
    rows: [
      ["Public list price", "USD, from $40/month for 700 message credits", "INR per workspace. Current prices are on the pricing page."],
      ["Free plan", "None. 7-day trial.", "1 chatbot, 50 conversations and 200 AI replies a month"],
      ["Shared inbox for a person", "From Basic, $150/month", "Every plan"],
      ["Channels", "Website, WhatsApp, Messenger, Instagram, Slack, voice", "Website widget and WordPress plugin only"],
      ["Integrations", "Many, including Zendesk, HubSpot, Salesforce, Shopify", "WordPress and WooCommerce. Leads export as CSV."],
    ],
    stayIf: [
      { title: "You need AI actions or voice", body: "Chatbase lists actions, procedures, and voice calls. We only answer website chat." },
      { title: "You run a helpdesk or CRM it connects to", body: "Chatbase connects to Zendesk, HubSpot, Salesforce, and others on Basic and up. We have no CRM sync." },
      { title: "You need WhatsApp, Messenger, or Instagram", body: "Chatbase includes those channels. We do not have them." },
    ],
    faq: [
      {
        question: "Does Chatbase have a free plan?",
        answer:
          "Not on the pricing page we read on 22 December 2026. It offered a 7-day trial, then Hobby at $40 a month. Instant Chat Support has a free plan with 200 AI replies a month that renews.",
      },
      {
        question: "How much does Chatbase cost in India?",
        answer:
          "Chatbase lists prices in US dollars: $40, $150, and $500 a month on 22 December 2026, with 20% off on yearly billing. An Indian card usually pays forex charges on top. Check chatbase.com/pricing before you buy.",
      },
      {
        question: "Can a person take over the chat?",
        answer:
          "On Chatbase, the shared inbox and ticketing start on the Basic plan. On Instant Chat Support, a person can take over from the inbox on every plan, including Free.",
      },
    ],
    related: ["/ai-chatbot-trained-on-your-data", "/chatbot-cost-in-india", "/pricing", "/integrations/wordpress"],
    verdict:
      "Choose Chatbase if you need AI actions, voice, or many helpdesk and CRM integrations. Choose Instant Chat Support if your questions arrive on your website and you want a free plan, a person taking over on every plan, and a flat price in rupees. Checked against Chatbase's pricing page on 22 December 2026.",
  },
  {
    slug: "crisp",
    lastVerified: "27 December 2026",
    name: "Crisp",
    keyword: "Crisp alternative in India",
    metaTitle: "Crisp Alternative in India | Instant Chat Support",
    metaDescription:
      "A Crisp alternative for Indian websites: AI replies on the free plan, a shared inbox where a person takes over, and monthly prices in rupees. Crisp prices checked 27 December 2026.",
    eyebrow: "Crisp alternative",
    headline: "A Crisp alternative with AI replies on the free plan",
    description:
      "Crisp is a shared inbox for chat, email and social channels, billed per workspace in US dollars from $45 a month. Its free plan has no AI credits. Instant Chat Support is a website chatbot with AI replies on every plan, including Free, and flat monthly prices in INR.",
    answerTitle: "What to compare before you pick Crisp",
    paragraphs: [
      "Crisp's pricing page, read on 27 December 2026, listed Free at $0 with 2 seats and 100 customer profiles, Mini at $45 a month per workspace with 4 seats, Essentials at $95 with 10 seats, and Plus at $295 with 20 or more seats and extra agents at $10 a month each. Any paid plan can be tried free for 14 days.",
      "On that page, AI is paid for with included credits: none on Free, $5 on Mini (around 90 automated conversations), $25 on Essentials (around 450) and $75 on Plus (around 1,350). White labelling, which removes the Crisp branding, is listed on Plus.",
      "Crisp is strong if you want one inbox for chat, email, Messenger, Instagram, WhatsApp and more, with many seats. Instant Chat Support is smaller. It answers website visitors from the pages and files you add, lets a person take over from one inbox on every plan, and bills a flat amount in rupees. We do not offer WhatsApp, email or social channels.",
    ],
    cards: [
      { title: "AI replies on the free plan", body: "One chatbot, 50 conversations, and 200 AI replies a month, answered from the pages you add. The allowance renews each month." },
      { title: "A person can take over", body: "The shared inbox is on every plan, including Free. The visitor taps Talk to a person and the chat waits for you." },
      { title: "Rupee billing", body: "Plans are listed and charged in INR through Razorpay, so an Indian card pays no dollar conversion." },
      { title: "WordPress plugin, no API key", body: "Download the plugin for a chatbot and activate it. On WooCommerce it can show a shopper their own order." },
      { title: "Website chat only", body: "If you need email, WhatsApp, Instagram or Messenger in the same inbox, Crisp covers more of that than we do." },
    ],
    columns: ["", "Crisp", "Instant Chat Support"],
    rows: [
      ["Public list price", "USD per workspace, from $45/month (Mini, 4 seats)", "INR per workspace. Current prices are on the pricing page."],
      ["Free plan", "2 seats, 100 customer profiles, no AI credits", "1 chatbot, 50 conversations and 200 AI replies a month"],
      ["AI replies", "Included credit: $5 on Mini, $25 on Essentials, $75 on Plus", "On every plan, including Free"],
      ["Channels", "Chat, email, Messenger, Instagram, WhatsApp, SMS and more are listed; check which plan has each", "Website widget and WordPress plugin only"],
    ],
    stayIf: [
      { title: "You answer on many channels", body: "Crisp brings email, Messenger, Instagram, WhatsApp and others into one inbox. We only answer website chat." },
      { title: "You have a large support team", body: "Crisp's Plus plan has 20 or more seats. We are built for small teams." },
      { title: "You need separate inboxes per team", body: "Crisp lists 2 sub-inboxes on Essentials and 5 on Plus, for splitting chats by team." },
    ],
    faq: [
      {
        question: "Does Crisp have a free plan?",
        answer:
          "Yes. On 27 December 2026 Crisp's free plan had 2 seats and 100 customer profiles, with no AI credits. Instant Chat Support's free plan includes 200 AI replies a month that renew.",
      },
      {
        question: "How much does Crisp cost in India?",
        answer:
          "Crisp lists prices in US dollars per workspace: $45, $95 and $295 a month on 27 December 2026. An Indian card usually pays forex charges on top. Check crisp.chat/pricing before you buy.",
      },
      {
        question: "Can a person take over the chat?",
        answer:
          "Yes on both. Crisp is built around a shared inbox. On Instant Chat Support, a person can take over from the inbox on every plan, including Free.",
      },
    ],
    related: ["/ai-chatbot-trained-on-your-data", "/chatbot-cost-in-india", "/pricing", "/live-chat"],
    verdict:
      "Choose Crisp if you need one inbox for many channels and a larger team. Choose Instant Chat Support if your questions arrive on your website and you want AI replies on the free plan, a person taking over on every plan, and a flat price in rupees. Checked against Crisp's pricing page on 27 December 2026.",
  },
];

export function getAlternative(slug: string) {
  return ALTERNATIVES.find((page) => page.slug === slug) ?? null;
}
