import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/register",
  title: "Create a free account",
  description: "Create a free Instant Chat Support account and put an AI chatbot trained on your own content on your website. No credit card required.",
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
