"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Fades `[data-reveal]` elements in as they scroll into view.
 * `data-reveal="2"` staggers the element by 2 × 80ms.
 */
export default function RevealRoot() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("reveal-ready");
    (window as unknown as { __icsReveal?: boolean }).__icsReveal = true;

    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)"));
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    for (const el of elements) {
      const step = Number(el.dataset.reveal);
      if (step > 0) el.style.setProperty("--reveal-delay", `${Math.min(step, 8) * 80}ms`);
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
