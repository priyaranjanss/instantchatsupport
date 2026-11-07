import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Minimal frame for pages end-customers reach from a chatbot
 * (ticket submission, ticket tracking, payment). Keeps the focus on the task.
 */
export default function PortalFrame({
  title,
  description,
  children,
  context,
  width = "narrow",
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Small label at the top, e.g. the business name. */
  context?: ReactNode;
  width?: "narrow" | "regular" | "wide";
}) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <header className="border-b border-border bg-white">
        <div
          className={cn(
            "mx-auto flex h-14 w-full items-center justify-between px-5",
            width === "wide" ? "max-w-5xl" : width === "regular" ? "max-w-3xl" : "max-w-xl"
          )}
        >
          <p className="truncate text-sm font-medium">{context ?? "Support"}</p>
          <Link href="/" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <Image src="/icon.svg" alt="" width={16} height={16} className="h-4 w-4" />
            Instant Chat Support
          </Link>
        </div>
      </header>
      <main
        className={cn(
          "mx-auto w-full flex-1 px-5 py-10",
          width === "wide" ? "max-w-5xl" : width === "regular" ? "max-w-3xl" : "max-w-xl"
        )}
      >
        {title ? <h1 className="text-xl font-semibold">{title}</h1> : null}
        {description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p> : null}
        <div className={title || description ? "mt-8" : ""}>{children}</div>
      </main>
    </div>
  );
}
