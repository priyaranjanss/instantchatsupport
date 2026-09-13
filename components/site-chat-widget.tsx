"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SKIP_PREFIXES = [
  "/widget-preview",
  "/dashboard",
  "/super-admin",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verification",
  "/plans",
];

function shouldSkipWidget(pathname: string) {
  return SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function removeSiteWidget() {
  document.querySelectorAll("script[data-ics-site-widget]").forEach((el) => el.remove());
  document.getElementById("ics-widget-host")?.remove();
}

/** Loads the live embed on public pages only — never on dashboard or chatbot preview. */
export function SiteChatWidget() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || shouldSkipWidget(pathname)) {
      removeSiteWidget();
      return;
    }

    if (document.querySelector("script[data-ics-site-widget]")) return;

    const script = document.createElement("script");
    script.src = "/widget.js?v=chat-173d4d-6";
    script.setAttribute("data-chatbot-id", "cmt37zi8c000pihdscwlrzdme");
    script.setAttribute("data-ics-site-widget", "true");
    document.body.appendChild(script);
  }, [pathname]);

  return null;
}
