import type { LucideIcon } from "lucide-react";
import { BellRing, FileCheck, Gauge, Hand, LayoutTemplate, RotateCcw } from "lucide-react";

/** Short reasons to pick ICS, shown on the homepage. Every line is in the product today. */
export type SitePromise = { title: string; body: string; href: string; icon: LucideIcon };

export const sitePromises: SitePromise[] = [
  {
    title: "No surprise bills",
    body: "\"Hi\", \"thanks\" and chats nobody finishes are free. A live meter warns you at 80%.",
    href: "/pricing",
    icon: Gauge,
  },
  {
    title: "Leave any time, money back",
    body: "Cancel in one click. Unused days go back to your card or UPI.",
    href: "/refund-policy",
    icon: RotateCcw,
  },
  {
    title: "A person is one tap away",
    body: "Customers can ask for a human in English, Hinglish or Hindi. You get a short summary.",
    href: "/features#inbox",
    icon: Hand,
  },
  {
    title: "Your phone rings for missed chats",
    body: "Add the inbox to your phone. It keeps ringing until someone replies.",
    href: "/features#inbox",
    icon: BellRing,
  },
  {
    title: "Answers you can check and fix",
    body: "Each answer shows its source. Turn your reply into the bot's answer in one tap.",
    href: "/features#knowledge-base",
    icon: FileCheck,
  },
  {
    title: "Free WordPress plugin",
    body: "No API key. Loads after your page and updates the bot when you edit a page.",
    href: "/integrations/wordpress",
    icon: LayoutTemplate,
  },
];
