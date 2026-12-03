/** Facts shared by the public legal pages. The contracting name on those pages stays "ICS". */
export const LEGAL_LAST_UPDATED = "28 November 2026";
/** Privacy policy only. Bumped when the processor list changed. */
export const PRIVACY_LAST_UPDATED = "3 December 2026";

/** Processors the product actually calls. Google Analytics is omitted unless a measurement ID is saved. */
export const LEGAL_SUBPROCESSORS = [
  { name: "Vercel", purpose: "Hosts the application." },
  { name: "MongoDB Atlas", purpose: "Stores account and product data. The database region is Mumbai." },
  { name: "Vercel Blob", purpose: "Stores uploaded files." },
  { name: "Hostinger", purpose: "SMTP email delivery for auth@ and support@instantchatsupport.com." },
  { name: "OpenRouter", purpose: "Generates chat replies from the message and retrieved knowledge-base passages. Customer data is not used to train a model." },
  { name: "Razorpay", purpose: "Takes payment. Card details stay with Razorpay. ICS does not store them." },
] as const;
