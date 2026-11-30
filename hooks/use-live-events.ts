"use client";

import { useEffect, useRef, useState } from "react";

type LiveHandlers = {
  onInbox?: () => void;
  onMessages?: (conversationId: string) => void;
  onNotifications?: (unread: number) => void;
};

/**
 * Subscribes to /api/live (Server-Sent Events). Returns whether the stream is
 * connected, so callers can fall back to polling when it is not (old browsers,
 * proxies that buffer streams).
 */
export function useLiveEvents(conversationId: string | null, handlers: LiveHandlers): boolean {
  const saved = useRef(handlers);
  saved.current = handlers;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") return;
    const url = conversationId ? `/api/live?c=${encodeURIComponent(conversationId)}` : "/api/live";
    const source = new EventSource(url);

    const onReady = () => setConnected(true);
    const onInbox = () => saved.current.onInbox?.();
    const onMessages = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data || "{}");
        if (data.conversationId) saved.current.onMessages?.(data.conversationId);
      } catch {}
    };
    const onNotifications = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data || "{}");
        saved.current.onNotifications?.(Number(data.unread) || 0);
      } catch {}
    };
    // A planned reconnect also fires "error"; connected flips back on the next "ready".
    const onError = () => setConnected(false);

    source.addEventListener("ready", onReady);
    source.addEventListener("inbox", onInbox);
    source.addEventListener("messages", onMessages as EventListener);
    source.addEventListener("notifications", onNotifications as EventListener);
    source.addEventListener("error", onError);

    return () => {
      source.close();
      setConnected(false);
    };
  }, [conversationId]);

  return connected;
}
