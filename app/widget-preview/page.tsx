"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { brand } from "@/tailwind.config";

function WidgetPreviewContent() {
  const searchParams = useSearchParams();
  const chatbotId = searchParams.get("chatbotId");
  const settingsJson = searchParams.get("settings");
  const [appearance, setAppearance] = useState<any>(null);

  // Widget interaction state - MUST be before early return
  const [isOpen, setIsOpen] = useState(false); // Start closed for preview
  const [currentView, setCurrentView] = useState<'conversation-list' | 'chat' | 'user-form'>('conversation-list');
  const [userInfo, setUserInfo] = useState<any>(null);
  const [messages, setMessages] = useState([
    { type: 'bot', content: 'Hello! How can I help you today?' },
    { type: 'user', content: 'Hi, I need some help' },
    { type: 'bot', content: 'Of course! I\'d be happy to help. What would you like to know?' },
  ]);
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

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
    const styleId = "chatflow-preview-styles";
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
      positionStyles.button = { right: 'auto', left: '24px', bottom: '24px' };
      positionStyles.window = { right: 'auto', left: '24px', bottom: '100px' };
    } else if (position === 'top-right') {
      positionStyles.button = { right: '24px', bottom: 'auto', top: '24px' };
      positionStyles.window = { right: '24px', bottom: 'auto', top: '100px' };
    } else if (position === 'top-left') {
      positionStyles.button = { right: 'auto', left: '24px', bottom: 'auto', top: '24px' };
      positionStyles.window = { right: 'auto', left: '24px', bottom: 'auto', top: '100px' };
    } else {
      positionStyles.button = { right: '24px', bottom: '24px' };
      positionStyles.window = { right: '24px', bottom: '100px' };
    }

    const css = `
      * {
        box-sizing: border-box;
      }
      #chatflow-widget {
        font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
        z-index: 999999;
        position: fixed;
      }
      #chatflow-button {
        position: fixed;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        border: none;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        z-index: 999999;
        ${appearance.buttonStyle === 'gradient'
        ? `background: linear-gradient(135deg, ${appearance.primaryColor || brand.blue} 0%, ${appearance.secondaryColor || brand.purple} 100%);`
        : appearance.buttonStyle === 'solid'
          ? `background: ${appearance.primaryColor || brand.blue};`
          : `background: transparent; border: 2px solid ${appearance.primaryColor || brand.blue};`
      }
        ${Object.entries(positionStyles.button).map(([key, value]) => `${key}: ${value};`).join(' ')}
      }
      #chatflow-button:hover {
        transform: translateY(-4px) scale(1.05);
        box-shadow: 0 12px 32px rgba(102, 126, 234, 0.5);
      }
      #chatflow-button svg {
        width: 32px;
        height: 32px;
        fill: white;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
      }
      #chatflow-chat-window {
        position: fixed;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        margin: 0;
        background: ${appearance.backgroundColor || '#ffffff'};
        border-radius: 0;
        box-shadow: none;
        display: none;
        flex-direction: column;
        overflow: hidden;
        z-index: 999998;
        animation: slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }
      #chatflow-chat-window.open {
        display: flex;
      }
      @keyframes slideUp {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      #chatflow-header {
        padding: 20px 24px;
        color: ${appearance.headerTextColor || '#ffffff'};
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: ${appearance.headerColor || appearance.primaryColor || brand.blue};
        border-bottom: none;
        position: relative;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      }
      #chatflow-header::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 100%);
        pointer-events: none;
      }
      #chatflow-header-content {
        display: flex;
        align-items: center;
        gap: 14px;
        position: relative;
        z-index: 1;
        flex: 1;
      }
      #chatflow-header-text {
        flex: 1;
      }
      #chatflow-header-text h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: -0.01em;
        line-height: 1.3;
        font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
      }
      #chatflow-header-text p {
        margin: 2px 0 0 0;
        font-size: 12px;
        opacity: 0.95;
        font-weight: 400;
      }
      #chatflow-avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: rgba(255,255,255,0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        border: 2px solid rgba(255,255,255,0.3);
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        flex-shrink: 0;
      }
      #chatflow-avatar svg {
        width: 24px;
        height: 24px;
        stroke: white;
        stroke-width: 2;
      }
      #chatflow-avatar::after {
        content: '';
        position: absolute;
        bottom: 0;
        right: 0;
        width: 12px;
        height: 12px;
        background: ${brand["green-dark"]};
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      }
      #chatflow-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        position: relative;
        z-index: 1;
      }
      #chatflow-close {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        cursor: pointer;
        font-size: 20px;
        padding: 0;
        width: 32px;
        height: 32px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        line-height: 1;
        font-weight: 600;
      }
      #chatflow-close:hover {
        background: rgba(255,255,255,0.3);
        transform: scale(1.1);
      }
        #chatflow-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px;
          background: #ffffff;
          scroll-behavior: smooth;
        }
      #chatflow-messages::-webkit-scrollbar {
        width: 6px;
      }
      #chatflow-messages::-webkit-scrollbar-track {
        background: transparent;
      }
      #chatflow-messages::-webkit-scrollbar-thumb {
        background: rgba(0,0,0,0.1);
        border-radius: 3px;
      }
        .chatflow-message {
          margin-bottom: 12px;
          display: flex;
        }
      .chatflow-message.user {
        justify-content: flex-end;
      }
        .chatflow-message-content {
          max-width: 75%;
          padding: 12px 16px;
          border-radius: ${appearance.messageRadius || 16}px;
          font-size: ${appearance.fontSize || 14}px;
          line-height: 1.5;
          word-wrap: break-word;
          position: relative;
          font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
        }
        .chatflow-message.bot .chatflow-message-content {
          background: ${appearance.messageBotBg || '#f1f5f9'};
          color: ${appearance.messageBotText || '#1e293b'};
          border: none;
          box-shadow: 0 1px 3px rgba(0,0,0,0.08);
          border-radius: ${appearance.messageRadius || 16}px ${appearance.messageRadius || 16}px ${appearance.messageRadius || 16}px 4px;
        }
        .chatflow-message.user .chatflow-message-content {
          color: ${appearance.messageUserText || '#ffffff'};
          background: ${appearance.messageUserBg || appearance.primaryColor || brand.blue};
          box-shadow: 0 2px 8px rgba(102, 126, 234, 0.25);
          border-radius: ${appearance.messageRadius || 16}px ${appearance.messageRadius || 16}px 4px ${appearance.messageRadius || 16}px;
        }
        #chatflow-input-area {
          padding: 14px 16px;
          background: ${appearance.inputBg || '#ffffff'};
          border-top: 1px solid ${appearance.inputBorder || '#e5e7eb'};
          display: flex;
          gap: 8px;
          align-items: center;
          flex-shrink: 0;
          position: relative;
        }
        #chatflow-input-wrapper {
          flex: 1;
          position: relative;
          display: flex;
          align-items: center;
        }
        #chatflow-input {
          width: 100%;
          padding: 12px 140px 12px 16px;
          border: 1.5px solid ${appearance.inputBorder || '#e5e7eb'};
          border-radius: ${appearance.buttonRadius || 24}px;
          font-size: ${appearance.fontSize || 15}px;
          outline: none;
          background: white;
          transition: all 0.2s ease;
          font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
          resize: none;
          max-height: 120px;
          min-height: 44px;
          line-height: 1.5;
          color: ${appearance.inputText || appearance.textColor || '#1f2937'};
          box-sizing: border-box;
        }
        #chatflow-input-buttons {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          gap: 4px;
          pointer-events: none;
        }
        #chatflow-emoji-btn,
        #chatflow-file-btn,
        #chatflow-mic-btn {
          padding: 4px;
          background: transparent;
          border: none;
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #6b7280;
          width: 28px;
          height: 28px;
          pointer-events: auto;
        }
        #chatflow-emoji-btn svg,
        #chatflow-file-btn svg,
        #chatflow-mic-btn svg {
          width: 16px;
          height: 16px;
          stroke-width: 2;
        }
        #chatflow-emoji-btn:hover,
        #chatflow-file-btn:hover,
        #chatflow-mic-btn:hover {
          background: #f3f4f6;
          color: ${brand.blue};
        }
        #chatflow-mic-btn.recording {
          background: #fee2e2;
          color: #ef4444;
          animation: pulse 1.5s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
        #chatflow-input:focus {
          border-color: ${appearance.primaryColor || brand.blue};
          background: white;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        #chatflow-send-btn {
          padding: 0;
          border: none;
          border-radius: 12px;
          color: white;
          cursor: pointer;
          font-size: 18px;
          font-weight: 600;
          transition: all 0.2s ease;
          box-shadow: 0 2px 6px rgba(102, 126, 234, 0.3);
          min-width: 44px;
          width: 44px;
          height: 44px;
          font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          ${appearance.buttonStyle === 'gradient'
        ? `background: linear-gradient(135deg, ${appearance.primaryColor || brand.blue} 0%, ${appearance.secondaryColor || brand.purple} 100%);`
        : appearance.buttonStyle === 'solid'
          ? `background: ${appearance.primaryColor || brand.blue};`
          : `background: transparent; border: 2px solid ${appearance.primaryColor || brand.blue}; color: ${appearance.primaryColor || brand.blue};`
      }
        }
        #chatflow-send-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }
      #chatflow-conversations-list {
        flex: 1;
        overflow-y: auto;
        background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
        padding: 16px;
      }
      #chatflow-user-form {
        padding: 24px;
        background: white;
        height: 100%;
        overflow-y: auto;
      }
      #chatflow-user-form input {
        width: 100%;
        padding: 10px 14px;
        border: 1.5px solid #e5e7eb;
        border-radius: 10px;
        font-size: 14px;
        outline: none;
        transition: all 0.2s;
        box-sizing: border-box;
        font-family: ${appearance.fontFamily || 'Inter'}, sans-serif;
      }
      #chatflow-user-form input:focus {
        border-color: ${appearance.primaryColor || brand.blue};
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
      }
    `;

    styleElement.textContent = css;
  }, [appearance]);

  // Auto scroll to bottom when messages change
  useEffect(() => {
    if (isOpen && appearance && currentView === 'chat') {
      setTimeout(() => {
        const messagesDiv = document.getElementById('chatflow-messages');
        if (messagesDiv) {
          messagesDiv.scrollTop = messagesDiv.scrollHeight;
        }
      }, 100);
    }
  }, [messages, isOpen, appearance, currentView]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.log('Speech recognition not supported');
      const micBtn = document.getElementById('chatflow-mic-btn');
      if (micBtn) {
        micBtn.style.display = 'none';
      }
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onstart = () => {
      console.log('Speech recognition started');
      setIsRecording(true);
      const micBtn = document.getElementById('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.add('recording');
        micBtn.setAttribute('title', 'Recording... Click to stop');
      }
    };

    rec.onresult = (event: any) => {
      const input = document.getElementById('chatflow-input') as HTMLTextAreaElement;
      if (!input) return;

      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      input.value = transcript;
      input.style.height = 'auto';
      input.style.height = input.scrollHeight + 'px';
    };

    rec.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
      const micBtn = document.getElementById('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }
    };

    rec.onend = () => {
      console.log('Speech recognition ended');
      setIsRecording(false);
      const micBtn = document.getElementById('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }
    };

    setRecognition(rec);

    // Add click handler for mic button
    const micBtn = document.getElementById('chatflow-mic-btn');
    const handleMicClick = () => {
      if (isRecording) {
        rec.stop();
      } else {
        try {
          const input = document.getElementById('chatflow-input') as HTMLTextAreaElement;
          if (input && !input.value.trim()) {
            input.value = '';
          }
          rec.start();
        } catch (error) {
          console.error('Error starting speech recognition:', error);
        }
      }
    };

    if (micBtn) {
      micBtn.addEventListener('click', handleMicClick);
    }

    return () => {
      if (rec) {
        rec.stop();
      }
      if (micBtn) {
        micBtn.removeEventListener('click', handleMicClick);
      }
    };
  }, [isRecording]);

  if (!appearance) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading preview...</p>
        </div>
      </div>
    );
  }

  const toggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen && !userInfo) {
      setCurrentView('conversation-list');
    } else if (!isOpen && userInfo) {
      setCurrentView('chat');
    }
  };

  const showConversationList = () => {
    setCurrentView('conversation-list');
  };

  const showUserForm = () => {
    setCurrentView('user-form');
  };

  const showChatView = () => {
    setCurrentView('chat');
  };

  const handleStartNewChat = () => {
    if (!userInfo) {
      setCurrentView('user-form');
    } else {
      setCurrentView('chat');
      setMessages([
        { type: 'bot', content: 'Hello! How can I help you today?' },
      ]);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameInput = document.getElementById('chatflow-form-name') as HTMLInputElement;
    const emailInput = document.getElementById('chatflow-form-email') as HTMLInputElement;

    if (nameInput && emailInput) {
      setUserInfo({
        name: nameInput.value,
        email: emailInput.value,
      });
      setCurrentView('chat');
      setMessages([
        { type: 'bot', content: 'Hello! How can I help you today?' },
      ]);
    }
  };

  const handleSendMessage = () => {
    const input = document.getElementById('chatflow-input') as HTMLTextAreaElement;
    if (!input || !input.value.trim()) return;

    const messageText = input.value.trim();

    // Add user message
    setMessages(prev => [...prev, { type: 'user', content: messageText }]);

    // Clear input
    input.value = '';
    input.style.height = 'auto';

    // Simulate bot response after a delay
    setTimeout(() => {
      setMessages(prev => [...prev, {
        type: 'bot',
        content: 'This is a preview response. Your chatbot will respond here based on your settings.'
      }]);
    }, 800);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    // Auto-resize textarea
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 80)}px`;
  };

  return (
    <div className="w-full h-screen bg-gray-100 relative">
      <div id="chatflow-widget">
        {/* Widget Button */}
        <button
          id="chatflow-button"
          aria-label="Open chat"
          onClick={toggleChat}
        >
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 2H4C2.9 2 2.01 2.9 2.01 4L2 22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM20 16H5.17L4.58 16.59L4 17.17V4H20V16ZM7 9H17V11H7V9ZM7 6H17V8H7V6ZM7 12H14V14H7V12Z" fill="currentColor" />
          </svg>
        </button>

        {/* Chat Window */}
        <div id="chatflow-chat-window" className={isOpen ? 'open' : ''}>
          {/* Header */}
          <div id="chatflow-header">
            <div id="chatflow-header-content">
              {currentView === 'chat' && (
                <button
                  onClick={showConversationList}
                  className="mr-2 bg-white/20 hover:bg-white/30 border-none text-white cursor-pointer text-xl p-0 w-9 h-9 rounded-full flex items-center justify-center transition-all"
                  aria-label="Back to conversations"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                </button>
              )}
              <div id="chatflow-avatar">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              <div id="chatflow-header-text">
                <h3 id="chatflow-title">Support Team</h3>
                <p id="chatflow-status">We're here to help!</p>
              </div>
            </div>
            <div id="chatflow-header-actions">
              <button id="chatflow-close" aria-label="Close chat" onClick={toggleChat}>×</button>
            </div>
          </div>

          {/* Conversation List View */}
          {currentView === 'conversation-list' && (
            <div id="chatflow-conversations-list" style={{ flex: 1, overflowY: 'auto', background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)', padding: '16px' }}>
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: '#1f2937' }}>Start New Conversation</h4>
                <button
                  onClick={handleStartNewChat}
                  type="button"
                  className="w-full p-4 bg-white border-2 border-gray-200 rounded-xl text-left cursor-pointer transition-all hover:border-primary hover:shadow-md flex items-center justify-between"
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#1f2937', marginBottom: '4px' }}>New Conversation</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>You can send us a message from here.</div>
                  </div>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: appearance?.primaryColor || brand.blue }}>
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </div>

              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 600, color: '#1f2937' }}>Recent Conversations</h4>
                <div style={{ textAlign: 'center', padding: '32px 16px', color: '#9ca3af', fontSize: '13px' }}>
                  No conversations yet
                </div>
              </div>
            </div>
          )}

          {/* User Form View */}
          {currentView === 'user-form' && (
            <div id="chatflow-user-form" style={{ padding: '24px', background: 'white', height: '100%', overflowY: 'auto' }}>
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{ width: '56px', height: '56px', margin: '0 auto 12px', background: `linear-gradient(135deg, ${appearance?.primaryColor || brand.blue} 0%, ${appearance?.secondaryColor || '#764ba2'} 100%)`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                </div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600, color: '#111827' }}>Welcome! 👋</h4>
                <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>Let's get started with your information</p>
              </div>
              <form id="chatflow-form" onSubmit={handleFormSubmit} noValidate>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: '#374151', fontWeight: 500 }}>
                    Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    id="chatflow-form-name"
                    required
                    placeholder="John Doe"
                    className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm outline-none transition-all focus:border-primary focus:shadow-sm"
                  />
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: '#374151', fontWeight: 500 }}>
                    Email <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="email"
                    id="chatflow-form-email"
                    required
                    placeholder="john@example.com"
                    className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm outline-none transition-all focus:border-primary focus:shadow-sm"
                  />
                </div>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', color: '#374151', fontWeight: 500 }}>
                    Subject <span style={{ fontSize: '12px', color: '#9ca3af' }}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    id="chatflow-form-subject"
                    placeholder="How can we help you?"
                    className="w-full px-3.5 py-2.5 border-2 border-gray-200 rounded-lg text-sm outline-none transition-all focus:border-primary focus:shadow-sm"
                  />
                </div>
                <button
                  type="submit"
                  id="chatflow-form-submit"
                  className="w-full py-3 text-white border-none rounded-lg text-base font-semibold cursor-pointer transition-all shadow-md hover:-translate-y-0.5 hover:shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${appearance?.primaryColor || brand.blue} 0%, ${appearance?.secondaryColor || '#764ba2'} 100%)`,
                    boxShadow: `0 4px 12px ${appearance?.primaryColor || brand.blue}40`,
                  }}
                >
                  Start Chat 💬
                </button>
              </form>
              <p style={{ marginTop: '16px', fontSize: '12px', color: '#9ca3af', textAlign: 'center' }}>
                We respect your privacy and will never share your information.
              </p>
            </div>
          )}

          {/* Chat View */}
          {currentView === 'chat' && (
            <>
              {/* Messages Area */}
              <div id="chatflow-messages">
                {messages.map((msg, index) => (
                  <div key={index} className={`chatflow-message ${msg.type === 'user' ? 'user' : ''}`}>
                    <div className="chatflow-message-content">
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>

              {/* Input Area */}
              <div id="chatflow-input-area">
                <div id="chatflow-input-wrapper">
                  <textarea
                    id="chatflow-input"
                    placeholder="Your message..."
                    rows={1}
                    onKeyDown={handleKeyPress}
                    onChange={handleInputChange}
                  />
                  <div id="chatflow-input-buttons">
                    <button id="chatflow-emoji-btn" type="button" aria-label="Add emoji">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                        <line x1="9" y1="9" x2="9.01" y2="9"></line>
                        <line x1="15" y1="9" x2="15.01" y2="9"></line>
                      </svg>
                    </button>
                    <button id="chatflow-file-btn" type="button" aria-label="Attach file">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                      </svg>
                    </button>
                    <button id="chatflow-mic-btn" type="button" aria-label="Voice input" title="Voice input">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                        <line x1="12" y1="19" x2="12" y2="23"></line>
                        <line x1="8" y1="23" x2="16" y2="23"></line>
                      </svg>
                    </button>
                  </div>
                </div>
                <button id="chatflow-send-btn" type="button" title="Send message" onClick={handleSendMessage}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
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
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading preview...</p>
        </div>
      </div>
    }>
      <WidgetPreviewContent />
    </Suspense>
  );
}
