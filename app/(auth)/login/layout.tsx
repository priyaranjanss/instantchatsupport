import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/login",
  title: "Sign in",
  description: "Sign in to your Instant Chat Support workspace to manage chatbots, conversations, leads, and tickets.",
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
