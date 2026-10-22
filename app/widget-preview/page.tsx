"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CHAT_ACCENT_COLOR } from "@/lib/chatbot-defaults";


function slackInitials(name: string) {
  const trimmed = (name || "?").trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (trimmed[0] || "?").toUpperCase();
}

function previewHeaders(): Record<string, string> {
  return { "Content-Type": "application/json" };
}

function WidgetPreviewContent() {
  const searchParams = useSearchParams();
  const chatbotId = searchParams.get("chatbotId");
  const settingsJson = searchParams.get("settings");
  const [appearance, setAppearance] = useState<any>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'conversation-list' | 'chat' | 'user-form'>('conversation-list');
  const [userInfo, setUserInfo] = useState<{ name: string; email: string } | null>(null);
  const [messages, setMessages] = useState<{ type: string; content: string }[]>([]);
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
          }),
        });
        const data = await res.json().catch(() => ({}));
        const reply =
          (typeof data.cleanText === 'string' && data.cleanText.trim()) ||
          (typeof data.response === 'string' && data.response.trim()) ||
          'Sorry, I could not generate a preview reply just now. Please try again.';
        setMessages((prev) => [...prev, { type: 'bot', content: reply }]);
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

  const handleSendMessage = async () => {
    const input = document.getElementById('ics-input') as HTMLTextAreaElement;
    if (!input || !input.value.trim() || isSending) return;

    const messageText = input.value.trim();
    input.value = '';
    input.style.height = 'auto';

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
        }),
      });
      const data = await res.json().catch(() => ({}));
      const reply =
        (typeof data.cleanText === 'string' && data.cleanText.trim()) ||
        (typeof data.response === 'string' && data.response.trim()) ||
        'Sorry, I could not generate a preview reply just now. Please try again.';
      setMessages((prev) => [...prev, { type: 'bot', content: reply }]);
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

    const brandColor = CHAT_ACCENT_COLOR;
    const radiusBtn = 16;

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
        font-family: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        z-index: 999999;
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
      }
      #ics-button {
        position: absolute;
        width: 56px;
        height: 56px;
        border-radius: ${radiusBtn}px;
        border: none;
        cursor: pointer;
        box-shadow: 0 8px 24px -4px rgba(23, 61, 77, 0.35), 0 4px 12px -2px rgba(0, 0, 0, 0.1);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        z-index: 999999;
        color: #ffffff;
        ${appearance.buttonStyle === 'outline'
        ? `background: #ffffff; color: ${brandColor}; border: 1.5px solid ${brandColor};`
        : `background: ${brandColor};`}
        ${Object.entries(positionStyles.button).map(([key, value]) => `${key}: ${value};`).join(' ')}
      }
      #ics-button:hover {
        transform: translateY(-2px) scale(1.03);
        box-shadow: 0 12px 28px -4px rgba(23, 61, 77, 0.45), 0 6px 16px -2px rgba(0, 0, 0, 0.12);
      }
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
        width: 100%;
        height: 100%;
        top: 0; left: 0; right: 0; bottom: 0;
        margin: 0;
        padding: 0;
        background: ${appearance.backgroundColor || '#ffffff'};
        border-radius: 0;
        display: none;
        flex-direction: column;
        overflow: hidden;
        z-index: 999998;
      }
      #ics-chat-window.open { display: flex; animation: icsPanelIn 0.22s cubic-bezier(0.16, 1, 0.3, 1); }
      @keyframes icsPanelIn {
        from { opacity: 0; transform: translateY(12px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      #ics-header {
        padding: 14px 16px;
        min-height: 64px;
        color: ${appearance.headerTextColor || '#ffffff'};
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: linear-gradient(135deg, ${brandColor} 0%, #0F2B37 100%);
        flex-shrink: 0;
        box-sizing: border-box;
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      #ics-header-content {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 0;
      }
      #ics-header-text { flex: 1; min-width: 0; }
      #ics-header-text h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: -0.015em;
        line-height: 1.25;
      }
      #ics-header-text p {
        margin: 3px 0 0 0;
        font-size: 12px;
        font-weight: 500;
        opacity: 0.85;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #ics-header-text p::before {
        content: "";
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10B981;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25);
      }
      #ics-avatar {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: rgba(255,255,255,0.15);
        border: 1px solid rgba(255,255,255,0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      #ics-avatar svg { width: 19px; height: 19px; stroke: white; stroke-width: 1.85; }
      #ics-header-actions { display: flex; align-items: center; gap: 4px; }
      #ics-close {
        background: transparent;
        border: none;
        color: white;
        cursor: pointer;
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        transition: background 0.15s ease;
      }
      #ics-close:hover { background: rgba(255,255,255,0.15); }
      #ics-messages {
        flex: 1;
        overflow-y: auto;
        padding: 12px 0 16px;
        background: #F8FAFC;
      }
      .ics-message {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 8px 16px;
      }
      .ics-message.user,
      .ics-message.bot { justify-content: flex-start; }
      .ics-message-compact { padding-top: 2px; padding-bottom: 2px; }
      .ics-message-compact .ics-message-avatar { visibility: hidden; }
      .ics-message-compact .ics-message-meta { display: none; }
      .ics-message-avatar {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: ${brandColor};
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .ics-message.user .ics-message-avatar {
        background: rgba(23, 61, 77, 0.12);
        color: ${brandColor};
      }
      .ics-message-body { min-width: 0; flex: 1; }
      .ics-message-meta {
        display: flex;
        align-items: baseline;
        gap: 8px;
        margin-bottom: 3px;
      }
      .ics-message-author {
        font-size: 13px;
        font-weight: 700;
        color: #0F172A;
      }
      .ics-message-time {
        font-size: 11px;
        color: #94A3B8;
      }
      .ics-message-content {
        max-width: 100%;
        padding: 10px 14px;
        font-size: ${appearance.fontSize || 13.5}px;
        line-height: 1.6;
        letter-spacing: -0.01em;
        word-wrap: break-word;
        border-radius: 12px;
        color: #1E293B;
        background: #ffffff;
        border: 1px solid #E2E8F0;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      }
      .ics-message.user .ics-message-content {
        background: ${brandColor};
        color: #ffffff;
        border: none;
      }
      #ics-input-area {
        padding: 12px 14px;
        background: ${appearance.inputBg || '#ffffff'};
        border-top: 1px solid ${appearance.inputBorder || '#E2E8F0'};
        display: flex;
        gap: 8px;
        align-items: flex-end;
        flex-shrink: 0;
      }
      #ics-input-wrapper { flex: 1; position: relative; }
      #ics-input {
        width: 100%;
        padding: 10px 96px 10px 14px;
        border: 1.5px solid ${appearance.inputBorder || '#E2E8F0'};
        border-radius: 12px;
        font-size: ${appearance.fontSize || 13.5}px;
        outline: none;
        background: #ffffff;
        resize: none;
        max-height: 96px;
        min-height: 42px;
        line-height: 1.45;
        color: ${appearance.inputText || appearance.textColor || '#0F172A'};
        font-family: inherit;
        transition: all 0.15s ease;
      }
      #ics-input:focus {
        border-color: ${brandColor};
        box-shadow: 0 0 0 3px rgba(23, 61, 77, 0.12);
      }
      #ics-input-buttons {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        align-items: center;
        gap: 2px;
      }
      #ics-emoji-btn, #ics-file-btn, #ics-mic-btn {
        width: 28px;
        height: 28px;
        padding: 0;
        background: transparent;
        border: none;
        cursor: pointer;
        border-radius: 6px;
        color: #64748B;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s ease;
      }
      #ics-emoji-btn:hover, #ics-file-btn:hover, #ics-mic-btn:hover {
        background: #F1F5F9;
        color: #0F172A;
      }
      #ics-mic-btn.recording { background: #FEF2F2; color: #DC2626; }
      #ics-send-btn {
        width: 42px;
        height: 42px;
        padding: 0;
        border: none;
        border-radius: 12px;
        color: #ffffff;
        cursor: pointer;
        background: ${brandColor};
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(23, 61, 77, 0.25);
        transition: all 0.15s ease;
      }
      #ics-send-btn:hover:not(:disabled) {
        background: #0F2B37;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(23, 61, 77, 0.35);
      }
      #ics-conversations-list {
        flex: 1;
        overflow-y: auto;
        background: #F8FAFC;
        padding: 18px;
      }
      #ics-user-form {
        padding: 24px 22px;
        background: #ffffff;
        height: 100%;
        overflow-y: auto;
      }
      #ics-user-form input {
        width: 100%;
        height: 42px;
        padding: 0 14px;
        border: 1.5px solid #E2E8F0;
        border-radius: 10px;
        font-size: 14px;
        outline: none;
        box-sizing: border-box;
        font-family: inherit;
        background: #F8FAFC;
        color: #0F172A;
        transition: all 0.15s ease;
      }
      #ics-user-form input::placeholder { color: #94A3B8; }
      #ics-user-form input:focus {
        background: #ffffff;
        border-color: ${brandColor};
        box-shadow: 0 0 0 3.5px rgba(23, 61, 77, 0.12);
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
              <div style={{ marginBottom: "20px" }}>
                <h4 style={{ margin: "0 0 8px 0", fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#6B7280" }}>New conversation</h4>
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="w-full px-3.5 py-3 bg-white border border-gray-200 rounded-[6px] text-left flex items-center justify-between cursor-pointer hover:border-gray-900 transition-colors"
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#111827", marginBottom: 2 }}>Start a conversation</div>
                    <div style={{ fontSize: 12, color: "#6B7280" }}>Send a message to our team</div>
                  </div>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
              <div>
                <h4 style={{ margin: "0 0 8px 0", fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#6B7280" }}>Recent</h4>
                <div style={{ textAlign: "center", padding: "28px 12px", color: "#9CA3AF", fontSize: 13 }}>
                  No conversations yet
                </div>
              </div>
            </div>
          )}

          {/* User Form View */}
          {currentView === "user-form" && (
            <div id="ics-user-form">
              <div style={{ marginBottom: 20 }}>
                <h4 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em", color: "#111827" }}>Before we start</h4>
                <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>A few details so we can help you faster.</p>
              </div>
              <form id="ics-form" onSubmit={handleFormSubmit} noValidate>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, marginBottom: 6, color: "#374151", fontWeight: 500 }}>
                    Name <span style={{ color: "#DC2626" }}>*</span>
                  </label>
                  <input type="text" id="ics-form-name" required placeholder="Your name" />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, marginBottom: 6, color: "#374151", fontWeight: 500 }}>
                    Email <span style={{ color: "#DC2626" }}>*</span>
                  </label>
                  <input type="email" id="ics-form-email" required placeholder="you@company.com" />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12, marginBottom: 6, color: "#374151", fontWeight: 500 }}>
                    Subject <span style={{ fontWeight: 400, color: "#9CA3AF" }}>optional</span>
                  </label>
                  <input type="text" id="ics-form-subject" placeholder="What do you need help with?" />
                </div>
                <button
                  type="submit"
                  id="ics-form-submit"
                  className="w-full h-10 text-white border-none text-sm font-semibold cursor-pointer"
                  style={{ background: CHAT_ACCENT_COLOR, borderRadius: 6 }}
                >
                  Continue
                </button>
              </form>
              <p style={{ marginTop: 14, fontSize: 11, color: "#9CA3AF", textAlign: "center" }}>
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
                        <div className="ics-message-content">
                          {msg.content}
                        </div>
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
                <button id="ics-send-btn" type="button" title="Send message" onClick={handleSendMessage} disabled={isSending}>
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


