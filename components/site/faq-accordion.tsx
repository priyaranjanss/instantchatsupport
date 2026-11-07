"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * FAQ accordion with smooth open/close. Native <details> can't animate in most browsers, so each
 * answer sits in a grid row that eases between 0fr and 1fr (height without measuring), with the
 * text fading in alongside. Several answers can be open at once, like <details>.
 * Reduced motion: the global reduced-motion rule makes the change instant.
 */
export function FaqAccordion({ items }: { items: Array<{ question: string; answer: string }> }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const baseId = useId();

  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <ul className="divide-y divide-border border-y border-border">
      {items.map((item, index) => {
        const expanded = open.has(index);
        const buttonId = `${baseId}-q${index}`;
        const panelId = `${baseId}-a${index}`;
        return (
          <li key={item.question}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(index)}
                className="flex w-full items-center justify-between gap-6 py-5 text-left text-base font-medium transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                {item.question}
                <span
                  aria-hidden
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent text-base leading-none text-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    expanded && "rotate-45"
                  )}
                >
                  +
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!expanded}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-5 text-sm leading-7 text-muted-foreground">{item.answer}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
