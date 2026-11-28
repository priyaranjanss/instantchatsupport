/**
 * The public help center at /help. Articles live here in code: edit the text, update `updated`,
 * and deploy. Bodies are Markdown. Order within a category follows `sortOrder`.
 */
export type HelpArticle = {
  title: string;
  slug: string;
  category: string;
  sortOrder: number;
  /** Last content change, as YYYY-MM-DD. Shown on the article and used in the sitemap. */
  updated: string;
  body: string;
};

export const HELP_ARTICLES: HelpArticle[] = [
  {
    title: "Create your workspace",
    slug: "create-your-workspace",
    category: "Getting started",
    sortOrder: 10,
    updated: "2026-11-28",
    body: `Sign up with your email and a password of at least 8 characters. Instant Chat Support sends a verification link before the workspace opens.

After you verify the address, sign in and you land on **Choose a plan**. You can continue on the Free plan, start a no-card trial of a paid plan, or pay now. The dashboard then shows your chatbots, inbox, and knowledge base.

One email belongs to one account. The role is set at signup and is not changed from the public registration form.`,
  },
  {
    title: "Install the chat widget",
    slug: "install-the-chat-widget",
    category: "Widget",
    sortOrder: 20,
    updated: "2026-11-28",
    body: `Open **Install & integrations** in the dashboard and choose a chatbot. The install page gives you one script tag to paste before \`</body>\` on your site.

The script loads \`/widget.js\` from your Instant Chat Support host and passes that chatbot's id. It works on a plain HTML site or any framework that can add a script.

The widget only answers on domains saved for that chatbot. Set the website URL on the chatbot so the allowed domain matches the site where you paste the script. The marketing homepage of Instant Chat Support does not embed this widget; it is only for your own site.

Visitors can type a message, attach an image, PDF, Word document, or text file up to 4 MB, and open **Submit a ticket** from the widget menu.`,
  },
  {
    title: "Train the bot",
    slug: "train-the-bot",
    category: "Knowledge",
    sortOrder: 30,
    updated: "2026-11-28",
    body: `The bot answers from the documents, FAQs, and pages you add under **Knowledge base**.

Open a chatbot and add a source. Each source is stored as one or more chunks. The bot page lists sources, chunks, and words. The knowledge overview counts those same stored chunks, grouped into sources, so the totals match the bot page after a save.

You can preview a conversation from the chatbot before you install the widget. Answers use the sources that were saved for that chatbot. If a chatbot has no sources, the overview marks it as having no content.`,
  },
  {
    title: "Inbox and human handoff",
    slug: "inbox-and-human-handoff",
    category: "Inbox",
    sortOrder: 40,
    updated: "2026-11-28",
    body: `Visitor chats appear in **Inbox**. The queues are Open, Needs a person, Waiting on visitor, Resolved, and Closed.

When a visitor asks to speak to a person, the chat moves to **Needs a person**. It stays unassigned, and the AI can still reply. The takeover banner and the owner label appear only after an agent clicks **Take over**. That assigns the chat and turns the AI off.

Opening a chat from the bell or the inbox only marks it read. It does not assign an owner. Hand the chat back to the AI from the same control when you are finished. A handoff stays in Needs a person until an agent takes over or the chat is resolved or closed.`,
  },
  {
    title: "Visitor tickets",
    slug: "visitor-tickets",
    category: "Tickets",
    sortOrder: 50,
    updated: "2026-11-28",
    body: `A visitor can open a ticket from the widget menu. That opens \`/submit-ticket\` with the chatbot id. They enter a name, email, subject, and details.

The ticket is saved on that chatbot and a bell notification is sent to the workspace owner. The visitor also receives an email with an access code and a link to the ticket. They can open it again from **Track a ticket** (\`/my-tickets\`) with that code.

\`/submit-ticket\` without a chatbot id is not the company contact form. It explains that the form is opened from a chat widget. To contact Instant Chat Support itself, use the contact page.

Inside the dashboard, visitor tickets are listed under the chatbot and from the visitor tickets page. A ticket notification opens that ticket, not only the list.`,
  },
  {
    title: "Billing and the free trial",
    slug: "billing-and-the-free-trial",
    category: "Billing",
    sortOrder: 60,
    updated: "2026-11-28",
    body: `Paid plans are billed monthly in INR through the existing checkout. **Pay now** on a plan card starts that checkout. No card is required to start a trial.

When trials are enabled in site settings, each paid plan shows **Start N-day free trial**. The length comes from the trial setting and defaults to 14 days. Starting a trial sets that plan to trialing and sets the period end to today plus the trial length. It does not open a payment session.

Each account can start one trial. A second attempt explains that the trial was already used. During the trial, the plan's feature limits apply. Settings shows the plan name, the Trial status, the end date, and **Subscribe now**, which uses the same payment flow as Pay now.

When the end date passes, the next sign-in or dashboard load locks the trial the same way the trial expiry job does. The paid **Pay now** option stays available. If trials are turned off, the trial button and the trial wording are hidden.`,
  },
  {
    title: "Account security",
    slug: "account-security",
    category: "Account",
    sortOrder: 70,
    updated: "2026-11-28",
    body: `New accounts must verify their email before they can use the workspace. The verification link expires; you can request another from the verification page.

If you forget the password, use **Reset password** on the sign-in page. The reset link is emailed to the account address and expires. Choose a new password of at least 8 characters.

Signed-in users change the password from **Settings**, under profile and security. Enter the current password and the new password twice. Sessions are stored in an httpOnly cookie. Signing out clears that cookie.

A suspended account cannot sign in. The sign-in page says the account is suspended instead of accepting the password.`,
  },
  {
    title: "Where to get help",
    slug: "where-to-get-help",
    category: "Getting started",
    sortOrder: 80,
    updated: "2026-11-28",
    body: `This help center is public. You do not need an account to read it. Use search on the help home page to look through article titles and bodies.

Workspace owners also have **Help & support** in the dashboard menu. That opens your own support tickets with Instant Chat Support, which is separate from the tickets your website visitors submit through the widget.

Published articles are managed by a super admin under **Help center**. Unpublished articles stay out of the public site and out of search.`,
  },
];
