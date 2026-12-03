"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { resolveChatAccent } from "@/lib/chatbot-defaults";


function slackInitials(name: string) {
  const trimmed = (name || "?").trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (trimmed[0] || "?").toUpperCase();
}

function rgbTriple(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
}

function shade(hex: string, amount: number) {
  const [r, g, b] = rgbTriple(hex).split(" ").map(Number);
  const mix = (v: number) => Math.round(v * (1 - amount));
  return `rgb(${mix(r)} ${mix(g)} ${mix(b)})`;
}

function previewHeaders(): Record<string, string> {
  return { "Content-Type": "application/json" };
}

function escapePreviewHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodePreviewEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function previewHref(url: string): string {
  const raw = url.trim();
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw
      .replace(/'/g, "%27")
      .replace(/"/g, "%22")
      .replace(/</g, "%3C")
      .replace(/>/g, "%3E")
      .replace(/&/g, "&amp;");
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "#";
    return parsed.href
      .replace(/'/g, "%27")
      .replace(/"/g, "%22")
      .replace(/</g, "%3C")
      .replace(/>/g, "%3E")
      .replace(/&/g, "&amp;");
  } catch {
    return "#";
  }
}

/** Same bot-bubble markdown as public/widget.js parseMarkdown. Text is escaped before any tags are added. */
function renderPreviewMarkdown(input: string): string {
  if (!input) return "";
  let text = escapePreviewHtml(decodePreviewEntities(input).replace(/\u0000/g, ""));
  const links: { label: string; href: string }[] = [];
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, url: string) => {
    const raw = decodePreviewEntities(url);
    if (!/^https?:\/\//i.test(raw) && raw.charAt(0) !== "/") return label;
    links.push({ label, href: previewHref(raw) });
    return `\u0000${links.length - 1}\u0000`;
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  text = text.replace(/_([^_]+)_/g, "<em>$1</em>");
  text = text.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => {
    const link = links[Number(index)];
    return `<a href="${link.href}" target="_blank" rel="noopener noreferrer">${link.label}</a>`;
  });
  text = text.replace(/\n\n/g, "</p><p>");
  text = `<p>${text}</p>`;
  return text.replace(/\n/g, "<br>");
}

function suggestionList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .slice(0, 3);
}

async function readPreviewChat(res: Response, onDelta: (text: string) => void) {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error || "AI response failed");
  }
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/event-stream") || !res.body) {
    const data = await res.json().catch(() => ({} as { cleanText?: string; response?: string; suggestions?: string[] }));
    const reply = (data.cleanText || data.response || "").trim();
    if (reply) onDelta(reply);
    return data;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let acc = "";
  let done: { cleanText?: string; response?: string } | null = null;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    let split = buffer.indexOf("\n\n");
    while (split >= 0) {
      const block = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      for (const line of block.split("\n")) {
        if (!line.startsWith("data:")) continue;
        let evt: { type?: string; text?: string; cleanText?: string; response?: string; error?: string; suggestions?: string[] };
        try {
          evt = JSON.parse(line.slice(5).trim());
        } catch {
          continue;
        }
        if (evt.type === "delta" && evt.text) {
          acc += evt.text;
          const marker = acc.indexOf("[[options]]");
          onDelta(marker >= 0 ? acc.slice(0, marker).trimEnd() : acc);
        } else if (evt.type === "done") {
          done = evt;
          const shown = evt.cleanText || acc;
          const marker = shown.indexOf("[[options]]");
          onDelta(marker >= 0 ? shown.slice(0, marker).trimEnd() : shown);
        } else if (evt.type === "error") {
          throw new Error(evt.error || "AI response failed");
        }
      }
      split = buffer.indexOf("\n\n");
    }
  }
  return done || { cleanText: acc, response: acc };
}

function WidgetPreviewContent() {
  const searchParams = useSearchParams();
  const chatbotId = searchParams.get("chatbotId");
  const settingsJson = searchParams.get("settings");
  const [appearance, setAppearance] = useState<any>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'conversation-list' | 'chat' | 'user-form'>('conversation-list');
  const [userInfo, setUserInfo] = useState<{ name: string; email: string } | null>(null);
  const [messages, setMessages] = useState<{ type: string; content: string; options?: string[] }[]>([]);
  const [isSending, setIsSending] = useState(false);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);
  };

  const showConversationList = () => {
    setCurrentView('conversation-list');
  };

  const handleStartNewChat = () => {
    setCurrentView('user-form');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameInput = document.getElementById('ics-form-name') as HTMLInputElement;
    const emailInput = document.getElementById('ics-form-email') as HTMLInputElement;
    const subjectInput = document.getElementById('ics-form-subject') as HTMLInputElement;
    if (!nameInput?.value.trim() || !emailInput?.value.trim()) return;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const subject = subjectInput ? subjectInput.value.trim() : '';

    setUserInfo({ name, email });
    setCurrentView('chat');

    const welcomeMsg = (appearance?.welcomeMessage as string) || 'Hello! How can I help you today?';
    const personalizedWelcome = name ? `Hello ${name}! ${welcomeMsg}` : welcomeMsg;

    if (subject) {
      setMessages([
        { type: 'bot', content: personalizedWelcome },
        { type: 'user', content: subject }
      ]);
      setIsSending(true);
      try {
        const res = await fetch(`/api/ai/chat${chatbotId ? `?chatbotId=${encodeURIComponent(chatbotId)}` : ''}`, {
          method: 'POST',
          headers: previewHeaders(),
          body: JSON.stringify({
            chatbotId,
            message: subject,
            preview: true,
            history: [],
            stream: true,
          }),
        });
        setMessages((prev) => [...prev, { type: 'bot', content: '' }]);
        const data = await readPreviewChat(res, (text) => {
          setMessages((prev) => {
            const next = prev.slice();
            const last = next[next.length - 1];
            if (last?.type === 'bot') next[next.length - 1] = { ...last, content: text };
            return next;
          });
        });
        const reply =
          (typeof data.cleanText === 'string' && data.cleanText.trim()) ||
          (typeof data.response === 'string' && data.response.trim()) ||
          '';
        const options = suggestionList(data.suggestions);
        setMessages((prev) => {
          const next = prev.slice();
          const last = next[next.length - 1];
          if (last?.type !== 'bot') return next;
          next[next.length - 1] = {
            ...last,
            content: reply || 'Sorry, I could not generate a preview reply just now. Please try again.',
            options: reply ? options : [],
          };
          return next;
        });
      } catch {
        setMessages((prev) => [
          ...prev,
          { type: 'bot', content: 'Sorry, I could not generate a preview reply just now. Please try again.' },
        ]);
      } finally {
        setIsSending(false);
      }
    } else {
      setMessages([
        { type: 'bot', content: personalizedWelcome }
      ]);
    }
  };

  const handleSendMessage = async (preset?: string) => {
    const input = document.getElementById('ics-input') as HTMLTextAreaElement | null;
    const messageText = typeof preset === "string" ? preset.trim() : input?.value.trim() || "";
    if (!messageText || isSending) return;

    if (input && typeof preset !== "string") {
      input.value = '';
      input.style.height = 'auto';
    }

    const history = messages.map((msg) => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    setMessages((prev) => [...prev, { type: 'user', content: messageText }]);
    setIsSending(true);

    try {
      const res = await fetch(`/api/ai/chat${chatbotId ? `?chatbotId=${encodeURIComponent(chatbotId)}` : ''}`, {
        method: 'POST',
        headers: previewHeaders(),
        body: JSON.stringify({
          chatbotId,
          message: messageText,
          preview: true,
          history,
          stream: true,
        }),
      });
      setMessages((prev) => [...prev, { type: 'bot', content: '' }]);
      const data = await readPreviewChat(res, (text) => {
        setMessages((prev) => {
          const next = prev.slice();
          const last = next[next.length - 1];
          if (last?.type === 'bot') next[next.length - 1] = { ...last, content: text };
          return next;
        });
      });
      const reply =
        (typeof data.cleanText === 'string' && data.cleanText.trim()) ||
        (typeof data.response === 'string' && data.response.trim()) ||
        '';
      const options = suggestionList(data.suggestions);
      setMessages((prev) => {
        const next = prev.slice();
        const last = next[next.length - 1];
        if (last?.type !== 'bot') return next;
        next[next.length - 1] = {
          ...last,
          content: reply || 'Sorry, I could not generate a preview reply just now. Please try again.',
          options: reply ? options : [],
        };
        return next;
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        { type: 'bot', content: 'Sorry, I could not generate a preview reply just now. Please try again.' },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 80)}px`;
  };

  useEffect(() => {
    if (settingsJson) {
      try {
        const parsed = JSON.parse(decodeURIComponent(settingsJson));
        setAppearance(parsed);
      } catch (e) {
        console.error("Failed to parse settings:", e);
      }
    }
  }, [settingsJson]);

  useEffect(() => {
    if (!appearance) return;

    // Apply appearance settings as CSS
    const styleId = "ics-preview-styles";
    let styleElement = document.getElementById(styleId);
    if (!styleElement) {
      styleElement = document.createElement("style");
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }

    const position = appearance.position || 'bottom-right';

    // Position styles
    const positionStyles: any = {};
    if (position === 'bottom-left') {
      positionStyles.button = { right: 'auto', left: '20px', bottom: '20px' };
      positionStyles.window = { right: 'auto', left: '20px', bottom: '20px' };
    } else if (position === 'top-right') {
      positionStyles.button = { right: '20px', bottom: 'auto', top: '20px' };
      positionStyles.window = { right: '20px', bottom: 'auto', top: '20px' };
    } else if (position === 'top-left') {
      positionStyles.button = { right: 'auto', left: '20px', bottom: 'auto', top: '20px' };
      positionStyles.window = { right: 'auto', left: '20px', bottom: 'auto', top: '20px' };
    } else {
      positionStyles.button = { right: '20px', bottom: '20px' };
      positionStyles.window = { right: '20px', bottom: '20px' };
    }

    const brandColor = resolveChatAccent(appearance?.primaryColor);

    // Mirrors public/widget.js — same tokens, same rules, full-bleed layout for the preview pane.
    const css = `
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }
      * { box-sizing: border-box; }
      #ics-widget {
        --ics-accent: ${brandColor};
        --ics-accent-rgb: ${rgbTriple(brandColor)};
        --ics-accent-hover: ${shade(brandColor, 0.18)};
        --ics-accent-soft: rgb(var(--ics-accent-rgb) / 0.10);
        --ics-accent-tint: #EEF3FE;
        --ics-navy: #172554;

        --ics-ink: #111827;
        --ics-ink-2: #1F2937;
        --ics-muted: #6B7280;
        --ics-faint: #9CA3AF;
        --ics-line: #E5E7EB;
        --ics-line-soft: #F3F4F6;
        --ics-surface: #FFFFFF;
        --ics-subtle: #F9FAFB;

        --ics-success: #059669;
        --ics-danger: #DC2626;
        --ics-danger-bg: #FEF2F2;

        --ics-r-panel: 12px;
        --ics-r-md: 8px;
        --ics-r-sm: 6px;
        --ics-r-pill: 999px;

        --ics-shadow-pop: 0 8px 24px -6px rgba(15, 23, 42, 0.16), 0 3px 8px -2px rgba(15, 23, 42, 0.08);
        --ics-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
        --ics-ease: cubic-bezier(0.16, 1, 0.3, 1);
        --ics-font: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        --ics-msg-size: ${appearance.fontSize || 13.5}px;

        font-family: var(--ics-font);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        color: var(--ics-ink);
        z-index: 999999;
        position: absolute;
        inset: 0;
      }
      #ics-widget button, #ics-widget input, #ics-widget textarea { font-family: inherit; }

      #ics-button {
        position: absolute;
        width: 56px;
        height: 56px;
        border: 1px solid transparent;
        border-radius: var(--ics-r-pill);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 999999;
        background: var(--ics-accent);
        color: #ffffff;
        box-shadow:
          0 8px 20px -4px rgb(var(--ics-accent-rgb) / 0.35),
          0 2px 6px -1px rgba(15, 23, 42, 0.12);
        transition: background 0.2s var(--ics-ease), border-color 0.2s var(--ics-ease), color 0.2s var(--ics-ease), box-shadow 0.2s var(--ics-ease), transform 0.2s var(--ics-ease);
        ${Object.entries(positionStyles.button).map(([key, value]) => `${key}: ${value};`).join(' ')}
      }
      #ics-button.ics-button-outline {
        background: var(--ics-surface);
        color: var(--ics-accent);
        border-color: var(--ics-accent);
      }
      #ics-button:hover {
        background: var(--ics-accent-hover);
        transform: translateY(-2px);
        box-shadow:
          0 12px 26px -4px rgb(var(--ics-accent-rgb) / 0.42),
          0 4px 10px -2px rgba(15, 23, 42, 0.14);
      }
      #ics-button.ics-button-outline:hover { background: var(--ics-accent-tint); }
      #ics-button svg {
        width: 24px;
        height: 24px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.85;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      #ics-chat-window {
        position: absolute;
        inset: 0;
        background: var(--ics-surface);
        display: none;
        flex-direction: column;
        overflow: hidden;
        z-index: 999998;
      }
      #ics-chat-window.open {
        display: flex;
        animation: icsPanelIn 0.22s var(--ics-ease);
      }
      @keyframes icsPanelIn {
        from { opacity: 0; transform: translateY(12px) scale(0.985); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      #ics-header {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        min-height: 62px;
        background: var(--ics-navy);
        color: #ffffff;
        border-bottom: 1px solid rgba(255, 255, 255, 0.16);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
      }
      #ics-header-content {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
      }
      #ics-avatar {
        width: 34px;
        height: 34px;
        border-radius: var(--ics-r-md);
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.22);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      #ics-avatar svg { width: 17px; height: 17px; stroke: #ffffff; stroke-width: 1.85; }
      #ics-header-text { flex: 1; min-width: 0; }
      #ics-header-text h3 {
        margin: 0;
        font-size: 14.5px;
        font-weight: 700;
        letter-spacing: -0.012em;
        line-height: 1.3;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #ics-header-text p,
      #ics-status {
        margin: 1px 0 0 0;
        font-size: 12px;
        font-weight: 500;
        color: rgba(255, 255, 255, 0.72);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #ics-status::before {
        content: "";
        width: 7px;
        height: 7px;
        border-radius: var(--ics-r-pill);
        background: var(--ics-success);
        box-shadow: 0 0 0 2px rgb(5 150 105 / 0.28);
        flex-shrink: 0;
      }
      #ics-header-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
      #ics-close {
        width: 30px;
        height: 30px;
        padding: 0;
        border: none;
        border-radius: var(--ics-r-sm);
        background: transparent;
        color: #ffffff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        line-height: 1;
        transition: background 0.15s var(--ics-ease);
      }
      #ics-close:hover { background: rgba(255, 255, 255, 0.14); }

      #ics-conversations-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        background: var(--ics-subtle);
        padding: 16px;
      }
      .ics-list-label {
        margin: 0 0 8px 0;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--ics-faint);
      }
      #ics-start-new-chat {
        width: 100%;
        padding: 12px 14px;
        background: var(--ics-surface);
        border: 1px solid var(--ics-line);
        border-radius: var(--ics-r-md);
        text-align: left;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        box-shadow: var(--ics-shadow-sm);
        transition: border-color 0.15s var(--ics-ease), box-shadow 0.15s var(--ics-ease);
      }
      #ics-start-new-chat:hover {
        border-color: var(--ics-accent);
        box-shadow: 0 0 0 3px var(--ics-accent-soft);
      }
      .ics-new-title { font-weight: 600; font-size: 13px; color: var(--ics-ink); margin-bottom: 2px; }
      .ics-new-sub { font-size: 12px; color: var(--ics-muted); }
      #ics-no-conversations {
        text-align: center;
        padding: 28px 12px;
        color: var(--ics-faint);
        font-size: 13px;
      }

      #ics-messages {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 16px 14px 12px;
        background: var(--ics-surface);
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
        scroll-behavior: smooth;
      }
      #ics-messages::-webkit-scrollbar,
      #ics-conversations-list::-webkit-scrollbar { width: 8px; }
      #ics-messages::-webkit-scrollbar-thumb,
      #ics-conversations-list::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: var(--ics-r-pill); border: 2px solid transparent; background-clip: content-box; }
      #ics-messages::-webkit-scrollbar-track,
      #ics-conversations-list::-webkit-scrollbar-track { background: transparent; }
      .ics-message {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        min-width: 0;
      }
      .ics-message.user { flex-direction: row-reverse; }
      .ics-message-compact { margin-top: -8px; }
      .ics-message-avatar {
        flex-shrink: 0;
        width: 24px;
        height: 24px;
        margin-top: 17px;
        border-radius: var(--ics-r-sm);
        background: var(--ics-accent);
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.01em;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        user-select: none;
      }
      .ics-message.user .ics-message-avatar { background: var(--ics-navy); }
      .ics-message-compact .ics-message-avatar { visibility: hidden; }
      .ics-message-body {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        min-width: 0;
        max-width: 80%;
      }
      .ics-message.user .ics-message-body { align-items: flex-end; }
      .ics-message-compact .ics-message-meta { visibility: hidden; height: 0; margin: 0; overflow: hidden; }
      .ics-message-meta {
        display: flex;
        align-items: baseline;
        gap: 8px;
        margin-bottom: 4px;
        padding: 0 2px;
      }
      .ics-message-author {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.01em;
        color: var(--ics-muted);
      }
      .ics-message-content {
        display: block;
        max-width: 100%;
        padding: 9px 12px;
        font-size: var(--ics-msg-size);
        line-height: 1.55;
        letter-spacing: -0.005em;
        word-wrap: break-word;
        overflow-wrap: break-word;
        background: var(--ics-line-soft);
        color: var(--ics-ink-2);
        border: none;
        border-radius: var(--ics-r-sm);
      }
      .ics-message.user .ics-message-content { background: var(--ics-accent); color: #ffffff; }
      .ics-message-content a { color: var(--ics-accent); text-decoration: underline; text-underline-offset: 2px; font-weight: 500; }
      .ics-message.user .ics-message-content a { color: inherit; }
      .ics-message-content strong { font-weight: 600; }
      .ics-message-content em { font-style: italic; }
      .ics-message-content p { margin: 0; padding: 0; }
      .ics-message-content p + p { margin-top: 8px; }
      .ics-reply-options { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .ics-quick-reply-btn {
        border: 1px solid var(--ics-line);
        border-radius: 999px;
        background: var(--ics-surface);
        color: var(--ics-ink-2);
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 7px 12px;
        cursor: pointer;
      }

      #ics-input-area {
        flex-shrink: 0;
        display: flex;
        gap: 8px;
        align-items: flex-end;
        padding: 12px;
        background: var(--ics-surface);
        border-top: 1px solid var(--ics-line);
      }
      #ics-input-wrapper { flex: 1; position: relative; min-width: 0; }
      #ics-input {
        width: 100%;
        padding: 11px 92px 11px 12px;
        border: 1px solid var(--ics-line);
        border-radius: var(--ics-r-md);
        font-size: var(--ics-msg-size);
        outline: none;
        background: var(--ics-surface);
        resize: none;
        max-height: 96px;
        min-height: 44px;
        line-height: 1.45;
        color: var(--ics-ink);
        transition: border-color 0.15s var(--ics-ease), box-shadow 0.15s var(--ics-ease);
      }
      #ics-input::placeholder { color: var(--ics-faint); }
      #ics-input:focus {
        border-color: var(--ics-accent);
        box-shadow: 0 0 0 3px var(--ics-accent-soft);
      }
      #ics-input-buttons {
        position: absolute;
        right: 7px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        align-items: center;
        gap: 2px;
      }
      #ics-emoji-btn, #ics-file-btn, #ics-mic-btn {
        width: 30px;
        height: 30px;
        padding: 0;
        background: transparent;
        border: none;
        cursor: pointer;
        border-radius: var(--ics-r-sm);
        color: var(--ics-muted);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s var(--ics-ease), color 0.15s var(--ics-ease);
      }
      #ics-emoji-btn:hover, #ics-file-btn:hover, #ics-mic-btn:hover {
        background: var(--ics-line-soft);
        color: var(--ics-ink);
      }
      #ics-mic-btn.recording { background: var(--ics-danger-bg); color: var(--ics-danger); }
      #ics-send-btn {
        width: 44px;
        height: 44px;
        padding: 0;
        border: none;
        border-radius: var(--ics-r-md);
        color: #ffffff;
        cursor: pointer;
        background: var(--ics-accent);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: background 0.15s var(--ics-ease);
      }
      #ics-send-btn:hover:not(:disabled) { background: var(--ics-accent-hover); }
      #ics-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }

      #ics-user-form {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 24px 22px;
        background: var(--ics-surface);
      }
      .ics-form-intro { margin-bottom: 22px; }
      .ics-form-intro h4 {
        margin: 0 0 6px 0;
        font-size: 17px;
        font-weight: 700;
        letter-spacing: -0.022em;
        color: var(--ics-ink);
      }
      .ics-form-intro p { margin: 0; font-size: 13px; color: var(--ics-muted); line-height: 1.5; }
      #ics-form label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.01em;
        color: var(--ics-ink-2);
        margin-bottom: 6px;
      }
      #ics-form .ics-field { margin-bottom: 16px; }
      .ics-req { color: var(--ics-danger); }
      .ics-opt { font-weight: 400; color: var(--ics-faint); }
      #ics-form input {
        width: 100%;
        height: 42px;
        padding: 0 14px;
        border: 1px solid var(--ics-line);
        border-radius: var(--ics-r-md);
        font-size: 14px;
        outline: none;
        background: var(--ics-surface);
        color: var(--ics-ink);
        transition: border-color 0.15s var(--ics-ease), box-shadow 0.15s var(--ics-ease);
      }
      #ics-form input::placeholder { color: var(--ics-faint); }
      #ics-form input:focus {
        border-color: var(--ics-accent);
        box-shadow: 0 0 0 3px var(--ics-accent-soft);
      }
      #ics-form-submit {
        width: 100%;
        height: 42px;
        border: none;
        border-radius: var(--ics-r-md);
        background: var(--ics-accent);
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s var(--ics-ease);
      }
      #ics-form-submit:hover { background: var(--ics-accent-hover); }
      .ics-form-note {
        margin-top: 14px;
        font-size: 11px;
        color: var(--ics-faint);
        text-align: center;
      }
    `;

    styleElement.textContent = css;
  }, [appearance]);

  useEffect(() => {
    if (isOpen && currentView === "chat") {
      const messagesDiv = document.getElementById("ics-messages");
      if (messagesDiv) messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
  }, [messages, isOpen, currentView]);

  if (!appearance) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="relative flex items-center justify-center h-12 w-12 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping opacity-60" />
            <svg className="h-12 w-12 animate-spin text-primary relative z-10" viewBox="0 0 50 50">
              <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="3.5" />
              <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-muted-foreground">Loading preview...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-screen bg-background relative overflow-hidden m-0 p-0">
      <div id="ics-widget">
        {/* Widget Launcher Button */}
        <button
          id="ics-button"
          type="button"
          aria-label="Open chat"
          onClick={toggleChat}
          className={appearance.buttonStyle === "outline" ? "ics-button-outline" : undefined}
          style={{ display: isOpen ? "none" : "flex" }}
        >
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4.5" y="4.5" width="15" height="15" rx="1.5"/>
            <path d="M8 10h8"/>
            <path d="M8 14h5.5"/>
          </svg>
        </button>

        {/* Chat Window */}
        <div id="ics-chat-window" className={isOpen ? "open" : ""}>
          <div id="ics-header">
            <div id="ics-header-content">
              {currentView === "chat" && (
                <button
                  type="button"
                  onClick={showConversationList}
                  className="mr-1 bg-transparent border-none text-white p-0 w-7 h-7 rounded-[6px] flex items-center justify-center cursor-pointer hover:bg-white/10"
                  aria-label="Back to conversations"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                </button>
              )}
              <div id="ics-avatar">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <div id="ics-header-text">
                <h3 id="ics-title">{appearance?.name || "Support Team"}</h3>
                <p id="ics-status">Online</p>
              </div>
            </div>
            <div id="ics-header-actions">
              <button
                id="ics-close"
                type="button"
                onClick={toggleChat}
                aria-label="Close chat"
                className="cursor-pointer hover:bg-white/10"
              >
                ×
              </button>
            </div>
          </div>

          {/* Conversation List View */}
          {currentView === "conversation-list" && (
            <div id="ics-conversations-list">
              <div style={{ marginBottom: "16px" }}>
                <h4 className="ics-list-label">New conversation</h4>
                <button
                  type="button"
                  id="ics-start-new-chat"
                  onClick={handleStartNewChat}
                >
                  <div>
                    <div className="ics-new-title">Start a conversation</div>
                    <div className="ics-new-sub">Send a message to our team</div>
                  </div>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
              <div>
                <h4 className="ics-list-label">Recent</h4>
                <div id="ics-no-conversations">No conversations yet</div>
              </div>
            </div>
          )}

          {/* User Form View */}
          {currentView === "user-form" && (
            <div id="ics-user-form">
              <div className="ics-form-intro">
                <h4>Before we start</h4>
                <p>A few details so we can help you faster.</p>
              </div>
              <form id="ics-form" onSubmit={handleFormSubmit} noValidate>
                <div className="ics-field">
                  <label>Name <span className="ics-req">*</span></label>
                  <input type="text" id="ics-form-name" required placeholder="Your name" />
                </div>
                <div className="ics-field">
                  <label>Email <span className="ics-req">*</span></label>
                  <input type="email" id="ics-form-email" required placeholder="you@company.com" />
                </div>
                <div className="ics-field">
                  <label>Subject <span className="ics-opt">optional</span></label>
                  <input type="text" id="ics-form-subject" placeholder="What do you need help with?" />
                </div>
                <button type="submit" id="ics-form-submit">
                  Continue
                </button>
              </form>
              <p className="ics-form-note">
                Your information stays private and is never shared.
              </p>
            </div>
          )}

          {/* Chat View */}
          {currentView === "chat" && (
            <>
              <div id="ics-messages">
                {messages.map((msg, index) => {
                  const compact = index > 0 && messages[index - 1].type === msg.type;
                  const isUser = msg.type === "user";
                  const author = isUser ? (userInfo?.name || "You") : "AI Assistant";
                  return (
                    <div key={index} className={`ics-message ${isUser ? "user" : "bot"}${compact ? " ics-message-compact" : ""}`}>
                      <div className="ics-message-avatar">{slackInitials(author)}</div>
                      <div className="ics-message-body">
                        <div className="ics-message-meta">
                          <span className="ics-message-author">{author}</span>
                        </div>
                        {isUser ? (
                          <div className="ics-message-content">{msg.content}</div>
                        ) : (
                          <div
                            className="ics-message-content"
                            dangerouslySetInnerHTML={{ __html: renderPreviewMarkdown(msg.content) }}
                          />
                        )}
                        {!isUser && msg.options && msg.options.length > 0 ? (
                          <div className="ics-reply-options">
                            {msg.options.map((option) => (
                              <button
                                key={option}
                                type="button"
                                className="ics-quick-reply-btn"
                                onClick={() => {
                                  setMessages((prev) => prev.map((item, itemIndex) => (
                                    itemIndex === index ? { ...item, options: [] } : item
                                  )));
                                  void handleSendMessage(option);
                                }}
                              >
                                {option}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div id="ics-input-area">
                <div id="ics-input-wrapper">
                  <textarea
                    id="ics-input"
                    placeholder="Write a message"
                    rows={1}
                    onKeyDown={handleKeyPress}
                    onChange={handleInputChange}
                  />
                  <div id="ics-input-buttons">
                    <button id="ics-emoji-btn" type="button" aria-label="Add emoji">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                        <line x1="9" y1="9" x2="9.01" y2="9"></line>
                        <line x1="15" y1="9" x2="15.01" y2="9"></line>
                      </svg>
                    </button>
                    <button id="ics-file-btn" type="button" aria-label="Attach file">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                      </svg>
                    </button>
                    <button id="ics-mic-btn" type="button" aria-label="Voice input" title="Voice input">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                        <line x1="12" y1="19" x2="12" y2="23"></line>
                        <line x1="8" y1="23" x2="16" y2="23"></line>
                      </svg>
                    </button>
                  </div>
                </div>
                <button id="ics-send-btn" type="button" title="Send message" onClick={() => void handleSendMessage()} disabled={isSending}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WidgetPreviewPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="relative flex items-center justify-center h-12 w-12 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping opacity-60" />
            <svg className="h-12 w-12 animate-spin text-primary relative z-10" viewBox="0 0 50 50">
              <circle className="opacity-20" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="3.5" />
              <circle className="opacity-90" cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="80" strokeDashoffset="60" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-muted-foreground">Loading preview...</p>
        </div>
      </div>
    }>
      <WidgetPreviewContent />
    </Suspense>
  );
}


