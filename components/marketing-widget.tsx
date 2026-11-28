"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

// Chatbot that powers the marketing site. Set per environment: IDs differ between databases.
const SITE_CHATBOT_ID = process.env.NEXT_PUBLIC_SITE_CHATBOT_ID?.trim() || "";

function hideOnThisPage(pathname: string) {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/widget-preview")
  );
}

/** The product's own chat bubble. Hidden in the workspace so it cannot cover inbox or preview controls. */
export default function MarketingWidget() {
  const pathname = usePathname() || "/";
  const hidden = hideOnThisPage(pathname);

  useEffect(() => {
    const host = document.getElementById("ics-widget-host");
    if (host) host.style.display = hidden ? "none" : "";
  }, [hidden]);

  if (hidden || !SITE_CHATBOT_ID) return null;

  return (
    <Script
      src="/widget.js"
      strategy="lazyOnload"
      data-chatbot-id={SITE_CHATBOT_ID}
    />
  );
}
