/*
 * Public contact details and social profiles for the website — the single source for the contact
 * page, footer, FAQ, privacy policy and terms. Edit them here.
 *
 * Leave a value as "" to hide it. With email, phone and address all empty the contact page shows
 * "Contact details have not been published yet." and the contact form is turned off, because the
 * form sends messages to `email`. With every social link empty the social card shows
 * "Social profiles have not been published yet."
 */
export const SITE_CONTACT = {
  /** Support email: shown on the site and receives contact-form messages. */
  email: "support@instantchatsupport.com",
  /** Phone number, e.g. "+91 98765 43210". */
  phone: "+91-7749914630",
  /** Office address; use \n for line breaks. */
  address: "Bangalore, India",

  /** Full profile URLs, e.g. "https://www.linkedin.com/company/your-company". */
  social: {
    linkedin: "https://www.linkedin.com/in/priyaranjan-sunani-6b6768380/",
    x: "https://x.com/priyaranjans_",
    instagram: "",
    facebook: "",
    youtube: "",
    github: "",
  },
} as const;

/** The details with blank values removed, ready to render. */
export const siteContact = {
  email: SITE_CONTACT.email.trim() || null,
  phone: SITE_CONTACT.phone.trim() || null,
  address: SITE_CONTACT.address.trim() || null,
};

export type SocialNetwork = keyof typeof SITE_CONTACT.social;

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  linkedin: "LinkedIn",
  x: "X",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  github: "GitHub",
};

/** Published social profiles, in the order above. */
export const siteSocial = (Object.keys(SITE_CONTACT.social) as SocialNetwork[])
  .map((network) => ({ network, label: SOCIAL_LABELS[network], url: SITE_CONTACT.social[network].trim() }))
  .filter((profile) => profile.url.length > 0);
