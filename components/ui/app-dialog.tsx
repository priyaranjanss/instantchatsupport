"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tone = "default" | "destructive" | "success" | "error";

type DialogOptions = {
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: Tone;
};

type DialogRequest = Required<Omit<DialogOptions, "description">> & {
  id: number;
  kind: "confirm" | "alert";
  description?: string;
  resolve: (value: boolean) => void;
};

let queue: DialogRequest[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emptyQueue: DialogRequest[] = [];

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function enqueue(kind: DialogRequest["kind"], input: DialogOptions | string) {
  const options = typeof input === "string" ? { description: input } : input;
  return new Promise<boolean>((resolve) => {
    queue = [
      ...queue,
      {
        id: nextId++,
        kind,
        title: options.title ?? (kind === "confirm" ? "Are you sure?" : "Notice"),
        description: options.description,
        confirmText: options.confirmText ?? (kind === "confirm" ? "Confirm" : "OK"),
        cancelText: options.cancelText ?? "Cancel",
        tone: options.tone ?? "default",
        resolve,
      },
    ];
    emit();
  });
}

export function confirmDialog(options: DialogOptions | string): Promise<boolean> {
  return enqueue("confirm", options);
}

export async function alertDialog(options: DialogOptions | string): Promise<void> {
  await enqueue("alert", options);
}

const toneIcon = {
  default: { Icon: Info, className: "bg-primary/10 text-primary" },
  destructive: { Icon: AlertTriangle, className: "bg-destructive/10 text-destructive" },
  success: { Icon: CheckCircle2, className: "bg-emerald-500/10 text-emerald-600" },
  error: { Icon: XCircle, className: "bg-destructive/10 text-destructive" },
} as const;

export function AppDialogHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => queue[0] ?? null,
    () => emptyQueue[0] ?? null
  );
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  const close = (result: boolean) => {
    if (!current) return;
    queue = queue.filter((request) => request.id !== current.id);
    emit();
    current.resolve(result);
  };

  useEffect(() => {
    if (!current) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Destructive confirms focus Cancel so Enter never triggers the dangerous action by default.
    const initialFocus =
      current.kind === "confirm" && current.tone === "destructive"
        ? cancelRef.current
        : confirmRef.current;
    initialFocus?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(false);
      } else if (event.key === "Tab") {
        const focusable = [cancelRef.current, confirmRef.current].filter(
          (el): el is HTMLButtonElement => !!el
        );
        if (focusable.length === 0) return;
        const index = focusable.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.shiftKey
          ? focusable[(index - 1 + focusable.length) % focusable.length]
          : focusable[(index + 1) % focusable.length];
        event.preventDefault();
        next.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  if (!mounted || !current) return null;

  const { Icon, className: iconClassName } = toneIcon[current.tone];
  const confirmVariant =
    current.tone === "destructive" || current.tone === "error" ? "destructive" : "default";

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in-0"
        onClick={() => close(false)}
        aria-hidden="true"
      />
      <div
        role={current.kind === "confirm" ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={current.description ? descriptionId : undefined}
        className="relative w-full max-w-md rounded-sm border border-border bg-card p-6 shadow-2xl animate-in fade-in-0 zoom-in-95"
      >
        <div className="flex gap-4">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              iconClassName
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
            <h2 id={titleId} className="text-sm font-semibold leading-tight text-foreground">
              {current.title}
            </h2>
            {current.description && (
              <p
                id={descriptionId}
                className="whitespace-pre-line break-words text-sm text-muted-foreground"
              >
                {current.description}
              </p>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {current.kind === "confirm" && (
            <Button ref={cancelRef} variant="outline" onClick={() => close(false)}>
              {current.cancelText}
            </Button>
          )}
          <Button ref={confirmRef} variant={confirmVariant} onClick={() => close(true)}>
            {current.confirmText}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
