/** Topics offered on the public contact form (shared by the form and its API route). */
export const CONTACT_TOPICS = ["Plans & pricing", "Custom setup", "Billing", "Partnership", "Something else"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
