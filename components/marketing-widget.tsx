"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const SITE_CHATBOT_ID = "cmw9co3bt0001l907w16x5df4";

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

  if (hidden) return null;

  return (
    <Script
      src="https://instantchatsupport.vercel.app/widget.js"
      strategy="afterInteractive"
      data-chatbot-id={SITE_CHATBOT_ID}
    />
  );
}
