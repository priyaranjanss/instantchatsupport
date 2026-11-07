"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Fades `[data-reveal]` elements in: what is on screen when the page loads (staggered by
 * `data-reveal="n"` × 80ms) and the rest as it scrolls into view. The same happens on the first
 * load and on every client-side navigation.
 *
 * The elements are hidden by CSS from the first paint (see "Scroll reveal" in globals.css), so this
 * only ever reveals — content is never shown and then hidden again.
 */
export default function RevealRoot() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("reveal-on"); // retires the CSS fail-safe

    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)"));
    const reveal = (el: HTMLElement) => {
      el.classList.add("is-revealed");
      // Once it has faded in, drop the stagger so later transitions (hover lift) aren't delayed.
      const delay = parseFloat(el.style.getPropertyValue("--reveal-delay")) || 0;
      window.setTimeout(() => el.style.removeProperty("--reveal-delay"), delay + 650);
    };

    for (const el of elements) {
      const step = Number(el.dataset.reveal);
      if (step > 0) el.style.setProperty("--reveal-delay", `${Math.min(step, 8) * 80}ms`);
    }

    // No IntersectionObserver, or no layout yet (zero-height viewport): just show everything.
    if (!("IntersectionObserver" in window) || !window.innerHeight) {
      elements.forEach(reveal);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveal(entry.target as HTMLElement);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    // Start on the next frame so the hidden state is painted first (a real fade, not a jump).
    const frame = window.requestAnimationFrame(() => elements.forEach((el) => observer.observe(el)));

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
