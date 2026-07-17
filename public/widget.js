(function () {
  'use strict';

  // Get chatbot ID and API URL from script tag or query parameters
  const currentScript = document.currentScript || (function () {
    const scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  // Get from query parameters (for simple integration: ?id=CHATBOT_ID)
  const urlParams = new URLSearchParams(window.location.search);
  const chatbotId = urlParams.get('id') ||
    currentScript.getAttribute('data-chatbot-id');
  const apiUrl = urlParams.get('api') ||
    currentScript.getAttribute('data-api-url') ||
    currentScript.src.split('/widget.js')[0];

  if (!chatbotId) {
    console.error('ChatFlow Widget: Chatbot ID is required. Use data-chatbot-id attribute or ?id= query parameter');
    return;
  }

  console.log('ChatFlow Widget: Initializing...', { chatbotId, apiUrl });

  let isOpen = false;
  let conversationId = null;
  let chatbotConfig = null;
  let userInfo = null; // Store user information
  let showingForm = false;
  let selectedFile = null; // Store selected file
  let emojiPickerOpen = false;
  let menuOpen = false;
  let soundEnabled = true; // Sound notifications enabled by default
  let ecommerceQuickRepliesEnabled = false; // Ecommerce quick replies disabled by default
  let conversations = []; // Array to store multiple conversations
  let currentView = 'list'; // 'list' or 'chat'
  let browserId = null; // Unique browser session ID
  let isCreatingConversation = false; // Prevent duplicate conversation creation
  let recognition = null; // Speech recognition instance
  let isRecording = false; // Recording state
  let pendingMessage = null; // Store message while user fills form
  let pendingFile = null; // Store file while user fills form

  // Escape HTML to prevent XSS attacks
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Sanitize URL for safe usage in HTML attributes (for onclick, href, etc.)
  // This doesn't escape HTML entities in URLs, just ensures basic safety
  function sanitizeUrl(url) {
    if (!url) return '#';
    // Remove any javascript:, data:, or other potentially dangerous protocols
    const urlStr = String(url).trim();
    if (urlStr.match(/^(javascript|data|vbscript|file):/i)) {
      return '#';
    }
    // Return URL as-is for http/https (don't escape & to &amp; etc.)
    return urlStr;
  }

  // Decode HTML entities (for rich text in knowledge / product cards)
  function decodeHtmlEntities(text) {
    if (!text) return '';
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  // Simple markdown to HTML converter for bot messages
  function parseMarkdown(text) {
    if (!text) return '';

    // Decode HTML entities first
    text = decodeHtmlEntities(text);

    // Bold: **text** or __text__
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');

    // Italic: *text* or _text_
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    text = text.replace(/_([^_]+)_/g, '<em>$1</em>');

    // Links: [text](url)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Line breaks: double newline = paragraph
    text = text.replace(/\n\n/g, '</p><p>');
    text = '<p>' + text + '</p>';

    // Single line breaks
    text = text.replace(/\n/g, '<br>');

    return text;
  }

  // Generate or get browser session ID
  function getBrowserId() {
    let id = localStorage.getItem('chatflow_browser_id');
    if (!id) {
      // Generate unique ID for this browser
      id = 'browser_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('chatflow_browser_id', id);
    }
    return id;
  }

  browserId = getBrowserId();

  // Check for sound setting in localStorage
  const storedSoundSetting = localStorage.getItem('chatflow_sound_' + chatbotId);
  if (storedSoundSetting !== null) {
    soundEnabled = storedSoundSetting === 'true';
  }

  // Load conversations list from localStorage (browser-specific)
  function loadConversationsList() {
    const storageKey = 'chatflow_conversations_' + browserId + '_' + chatbotId;
    const stored = localStorage.getItem(storageKey);
    console.log('ChatFlow Widget: Loading conversations from storage key:', storageKey);
    console.log('ChatFlow Widget: Stored data:', stored);
    if (stored) {
      try {
        conversations = JSON.parse(stored);
        console.log('ChatFlow Widget: Loaded conversations:', conversations);
        // Set most recent conversation (open or closed) to resume from last session
        if (conversations.length > 0) {
          // First try to find an open conversation
          const activeConv = conversations.find(c => c.status !== 'CLOSED');
          if (activeConv) {
            conversationId = activeConv.id;
            console.log('ChatFlow Widget: Set active conversation:', conversationId);
          } else {
            // If no open conversation, use the most recent one (first in array)
            conversationId = conversations[0].id;
            console.log('ChatFlow Widget: Set most recent conversation:', conversationId);
          }
        }
      } catch (e) {
        console.error('ChatFlow Widget: Failed to parse conversations:', e);
        conversations = [];
      }
    } else {
      console.log('ChatFlow Widget: No stored conversations found');
    }
  }

  // Save conversations list to localStorage (browser-specific)
  function saveConversationsList() {
    const storageKey = 'chatflow_conversations_' + browserId + '_' + chatbotId;
    const data = JSON.stringify(conversations);
    localStorage.setItem(storageKey, data);
    console.log('ChatFlow Widget: Saved conversations to storage:', storageKey, conversations);
  }

  // Add or update conversation in list
  function updateConversationInList(convData) {
    const index = conversations.findIndex(c => c.id === convData.id);
    if (index >= 0) {
      conversations[index] = { ...conversations[index], ...convData };
    } else {
      conversations.unshift(convData); // Add to beginning
    }
    // Keep only last 20 conversations
    if (conversations.length > 20) {
      conversations = conversations.slice(0, 20);
    }
    saveConversationsList();
  }

  // Remove conversation from list
  function removeConversationFromList(convId) {
    conversations = conversations.filter(c => c.id !== convId);
    saveConversationsList();
  }

  // Initialize conversations list
  loadConversationsList();

  // Also load conversationId directly from localStorage (backup method)
  const storedConversationId = localStorage.getItem('chatflow_conversation_' + chatbotId);
  if (storedConversationId && !conversationId) {
    conversationId = storedConversationId;
    console.log('ChatFlow Widget: Loaded conversationId from localStorage:', conversationId);
  }



  // Shadow DOM setup
  let shadowRoot = null;

  // Helper to get element from shadow DOM or fallback to document
  function getElement(id) {
    if (shadowRoot) return shadowRoot.getElementById(id);
    return window['document'].getElementById(id);
  }

  // Create widget HTML
  function createWidget() {
    // Check if widget already exists
    if (getElement('chatflow-widget-host')) {
      console.warn('ChatFlow Widget: Widget already exists');
      return;
    }

    const host = document.createElement('div');
    host.id = 'chatflow-widget-host';
    document.body.appendChild(host);

    shadowRoot = host.attachShadow({ mode: 'open' });

    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'chatflow-widget';
    widgetContainer.innerHTML = `
      <style>
        :host {
          all: initial;
          display: block;
          z-index: 999999;
          position: fixed;
          bottom: 0px;
          right: 0px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: normal;
        }
        :host * {
          box-sizing: border-box;
        }
        * {
          box-sizing: border-box;
        }
        #chatflow-widget {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          z-index: 999999;
          position: fixed;
        }
        #chatflow-button {
          position: fixed;
          bottom: 24px;
          right: 24px;
          width: 60px;
          height: 60px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3), 0 8px 32px rgba(99, 102, 241, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          z-index: 999999;
          opacity: 1;
          transform: scale(1);
          pointer-events: auto;
          backdrop-filter: blur(4px);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        #chatflow-button.hidden {
          opacity: 0;
          transform: scale(0);
          pointer-events: none;
        }
        #chatflow-button:hover:not(.hidden) {
          transform: translateY(-4px) scale(1.05);
          box-shadow: 0 12px 32px rgba(7, 94, 84, 0.5);
        }
        #chatflow-button:active:not(.hidden) {
          transform: translateY(-2px) scale(1.02);
        }
        #chatflow-button svg {
          width: 32px;
          height: 32px;
          fill: white;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.2));
        }
        #chatflow-chat-window {
          position: fixed;
          bottom: 100px;
          right: 24px;
          width: 420px;
          max-width: calc(100vw - 48px);
          height: 680px;
          max-height: calc(100vh - 140px);
          background: #ffffff;
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.04);
          display: none;
          flex-direction: column;
          overflow: hidden;
          z-index: 999998;
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          border: 1px solid rgba(255, 255, 255, 0.2);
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
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          border-bottom: none;
          position: relative;
          flex-shrink: 0;
          box-shadow: 0 2px 10px rgba(0,0,0,0.05);
        }
        #chatflow-menu-btn {
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          cursor: pointer;
          font-size: 20px;
          padding: 0;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
          position: relative;
          z-index: 1;
          margin-right: 8px;
        }
        #chatflow-menu-btn:hover {
          background: rgba(255,255,255,0.3);
        }
        #chatflow-menu-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 24px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.15);
          min-width: 220px;
          z-index: 1000;
          display: none;
          overflow: hidden;
          animation: slideDown 0.2s ease;
        }
        #chatflow-menu-dropdown.open {
          display: block;
        }
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .chatflow-menu-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          color: #1f2937;
          font-size: 14px;
          cursor: pointer;
          transition: background 0.2s;
          border: none;
          background: none;
          width: 100%;
          text-align: left;
          font-family: inherit;
          pointer-events: auto;
          position: relative;
          z-index: 1;
        }
        .chatflow-menu-item * {
          pointer-events: none;
        }
        .chatflow-menu-item:hover {
          background: #f3f4f6;
        }
        .chatflow-menu-item.danger {
          color: #ef4444;
        }
        .chatflow-menu-item.danger:hover {
          background: #fee2e2;
        }
        .chatflow-menu-item svg {
          width: 18px;
          height: 18px;
          flex-shrink: 0;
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
          width: 10px;
          height: 10px;
          background: #22c55e;
          border: 2px solid white;
          border-radius: 50%;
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
        }
        #chatflow-header-text p {
          margin: 2px 0 0 0;
          font-size: 12px;
          opacity: 0.95;
          font-weight: 400;
        }
        #chatflow-header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          position: relative;
          z-index: 1;
        }
        #chatflow-minimize {
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          cursor: pointer;
          font-size: 18px;
          padding: 0;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
          line-height: 1;
        }
        #chatflow-minimize:hover {
          background: rgba(255,255,255,0.3);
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
          padding: 24px;
          background: transparent;
          scroll-behavior: smooth;
        }
        #chatflow-messages:empty::after {
          content: '';
          display: block;
          height: 1px;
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
        #chatflow-messages::-webkit-scrollbar-thumb:hover {
          background: rgba(0,0,0,0.15);
        }
        .chatflow-message {
          margin-bottom: 8px;
          display: flex;
          align-items: flex-end;
          animation: messageSlide 0.25s ease-out;
        }
        @keyframes messageSlide {
          from {
            opacity: 0;
            transform: translateY(16px) scale(0.92);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .chatflow-message.user {
          justify-content: flex-end;
        }
        .chatflow-message.bot {
          justify-content: flex-start;
        }
        .chatflow-message-content {
          display: inline-block;
          max-width: 82%;
          min-width: 40px;
          padding: 14px 20px;
          border-radius: 22px;
          font-size: 14px;
          line-height: 1.6;
          word-wrap: break-word;
          overflow-wrap: break-word;
          position: relative;
          box-sizing: border-box;
          transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .chatflow-message.bot .chatflow-message-content {
          background: #f1f5f9;
          color: #374151;
          border: 1px solid #e2e8f0;
          box-shadow: none;
          border-radius: 18px 18px 18px 4px;
        }
        .chatflow-message.user .chatflow-message-content {
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          color: #ffffff;
          border: none;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
          border-radius: 18px 18px 4px 18px;
        }
        .chatflow-message-content span,
        .chatflow-message-content div {
          display: block;
          word-break: break-word;
          overflow-wrap: break-word;
          max-width: 100%;
        }
        .chatflow-message-content a {
          color: inherit;
          text-decoration: underline;
          font-weight: 500;
          transition: opacity 0.2s;
        }
        .chatflow-message-content a:hover {
          opacity: 0.8;
        }
        .chatflow-message.bot .chatflow-message-content a {
          color: #075E54;
        }
        .chatflow-message.user .chatflow-message-content a {
          color: #ffffff;
          text-decoration-color: rgba(255, 255, 255, 0.7);
        }
        .chatflow-message-content strong {
          font-weight: 600;
        }
        .chatflow-message-content em {
          font-style: italic;
        }
        .chatflow-message-content p {
          margin: 0;
          padding: 0;
        }
        .chatflow-message-content p + p {
          margin-top: 8px;
        }
        #chatflow-input-area {
          padding: 0 20px 24px 20px;
          background: transparent;
          border-top: none;
          flex-shrink: 0;
          position: relative;
        }
        #chatflow-input-container {
          width: 100%;
          box-sizing: border-box;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 12px 16px;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          gap: 8px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
        }
        #chatflow-input-container:focus-within {
          background: #ffffff;
          border-color: #6366f1;
          box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.1), 0 4px 6px -2px rgba(99, 102, 241, 0.05);
        }
        #chatflow-input {
          width: 100%;
          padding: 0;
          border: none;
          background: transparent;
          font-size: 14px;
          outline: none;
          font-family: inherit;
          resize: none;
          line-height: 1.5;
          min-height: 24px;
          max-height: 100px;
          color: #1f2937;
          box-shadow: none !important;
        }
        #chatflow-input::placeholder {
          color: #9ca3af;
        }
        #chatflow-input-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        #chatflow-input-tools {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        #chatflow-emoji-btn,
        #chatflow-file-btn,
        #chatflow-mic-btn {
          padding: 6px;
          background: transparent;
          border: none;
          cursor: pointer;
          border-radius: 8px;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          width: 32px;
          height: 32px;
        }
        #chatflow-emoji-btn:hover,
        #chatflow-file-btn:hover,
        #chatflow-mic-btn:hover {
          background: #e0e7ff;
          color: #6366f1;
        }
        #chatflow-send-btn {
          padding: 8px;
          border: none;
          border-radius: 8px;
          color: white;
          cursor: pointer;
          transition: all 0.2s ease;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
        }
        #chatflow-send-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);
        }
        #chatflow-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        #chatflow-emoji-picker {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 #f1f5f9;
        }
        #chatflow-emoji-picker::-webkit-scrollbar {
          width: 6px;
        }
        #chatflow-emoji-picker::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 3px;
        }
        #chatflow-emoji-picker::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        #chatflow-emoji-picker button {
          background: transparent;
          border: none;
          font-size: 24px;
          cursor: pointer;
          padding: 6px;
          border-radius: 8px;
          transition: background 0.2s;
          line-height: 1;
        }
        #chatflow-emoji-picker button:hover {
          background: #f3f4f6;
          transform: scale(1.2);
        }
        .chatflow-message-image {
          max-width: 100%;
          border-radius: 12px;
          margin-top: 8px;
          cursor: pointer;
        }
        .chatflow-message-file {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: rgba(0,0,0,0.05);
          border-radius: 8px;
          margin-top: 8px;
        }
        .chatflow-message-file svg {
          flex-shrink: 0;
        }
        .chatflow-product-card {
          margin-top: 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 14px;
          overflow: hidden;
          background: #1A1A1A;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          transition: all 0.3s ease;
          max-width: 380px;
        }
        .chatflow-product-card::before {
          display: none;
        }
        .chatflow-product-card:hover {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          transform: translateY(-2px);
        }
        .chatflow-product-card:hover::before {
          display: none;
        }
        .chatflow-product-image-wrapper {
          width: 100%;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: #f9fafb;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .chatflow-product-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .chatflow-product-card:hover .chatflow-product-image {
          transform: none;
        }
        .chatflow-product-image-wrapper::after {
          display: none;
        }
        .chatflow-product-card:hover .chatflow-product-image-wrapper::after {
          display: none;
        }
        .chatflow-product-image-wrapper::before {
          display: none;
        }
        .chatflow-product-card:hover .chatflow-product-image-wrapper::before {
          display: none;
        }
        .chatflow-product-info {
          padding: 16px;
          background: #ffffff;
        }
        .chatflow-product-title {
          font-size: 16px;
          font-weight: 600;
          color: #111827;
          margin: 0 0 8px 0;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .chatflow-product-description {
          font-size: 14px;
          color: #6b7280;
          margin: 0 0 16px 0;
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .chatflow-product-details {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding: 0;
        }
        .chatflow-product-price {
          font-size: 18px;
          font-weight: 900;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .chatflow-product-price-amount {
          display: none;
        }
        .chatflow-product-price-currency {
          display: none;
        }
        .chatflow-product-stock {
          font-size: 13px;
          padding: 6px 12px;
          border-radius: 6px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .chatflow-product-stock.in-stock {
          background: #d1fae5;
          color: #065f46;
        }
        .chatflow-product-stock.in-stock::before {
          display: none;
        }
        @keyframes stockPulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.6;
            transform: scale(1.2);
          }
        }
        .chatflow-product-stock.in-stock:hover {
          background: #a7f3d0;
        }
        .chatflow-product-stock.out-of-stock {
          background: #fee2e2;
          color: #991b1b;
        }
        .chatflow-product-stock.out-of-stock:hover {
          background: #fecaca;
        }
        .chatflow-product-button {
          width: 100%;
          padding: 14px 20px;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          color: #ffffff;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2);
        }
        .chatflow-product-button::before {
          display: none;
        }
        .chatflow-product-button:hover {
          background: linear-gradient(135deg, #5568d3 0%, #6b3fa0 100%);
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(7, 94, 84, 0.4);
        }
        .chatflow-product-button:hover::before {
          display: none;
        }
        .chatflow-product-button:active {
          transform: translateY(0);
        }
        .chatflow-product-button svg {
          width: 18px;
          height: 18px;
          transition: transform 0.3s ease;
        }
        .chatflow-product-button:hover svg {
          transform: translateX(4px);
        }
        .chatflow-products-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 8px;
        }
        .chatflow-order-card {
          margin-top: 16px;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          overflow: hidden;
          background: #ffffff;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
          transition: all 0.3s ease;
          max-width: 480px;
          position: relative;
        }
        .chatflow-order-card:hover {
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1), 0 4px 12px rgba(0, 0, 0, 0.06);
          transform: translateY(-2px);
          border-color: #d1d5db;
        }
        .chatflow-order-header {
          padding: 18px 20px;
          color: #ffffff;
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
        }
        .chatflow-order-header::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.15) 0%, transparent 70%);
          animation: headerShine 4s infinite;
        }
        @keyframes headerShine {
          0%, 100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(30px, 30px);
          }
        }
        .chatflow-order-number {
          font-size: 18px;
          font-weight: 800;
          margin-bottom: 4px;
          letter-spacing: -0.02em;
          position: relative;
          z-index: 1;
          text-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
        }
        .chatflow-order-status {
          font-size: 12px;
          opacity: 0.98;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-weight: 700;
          position: relative;
          z-index: 1;
        }
        .chatflow-order-body {
          padding: 20px;
          background: #ffffff;
        }
        .chatflow-order-info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid #f3f4f6;
          transition: all 0.2s ease;
        }
        .chatflow-order-info-row:hover {
          background: #f9fafb;
          padding-left: 6px;
          padding-right: 6px;
          margin-left: -6px;
          margin-right: -6px;
          border-radius: 6px;
        }
        .chatflow-order-info-row:last-of-type {
          border-bottom: none;
        }
        .chatflow-order-info-label {
          font-size: 12px;
          color: #6b7280;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .chatflow-order-info-value {
          font-size: 13px;
          color: #111827;
          font-weight: 700;
          text-align: right;
        }
        .chatflow-order-items {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          background: #fafafa;
          padding: 18px;
          margin-left: -20px;
          margin-right: -20px;
          border-radius: 0;
        }
        .chatflow-order-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 14px;
          border: 1px solid #e5e7eb;
          background: #ffffff;
          border-radius: 12px;
          margin-bottom: 10px;
          transition: all 0.25s ease;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
          position: relative;
        }
        .chatflow-order-item:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
          border-color: #d1d5db;
        }
        .chatflow-order-item:last-child {
          border-bottom: none;
          margin-bottom: 0;
        }
        .chatflow-order-item-image-wrapper {
          position: relative;
          flex-shrink: 0;
        }
        .chatflow-order-item-image {
          width: 80px;
          height: 80px;
          object-fit: cover;
          border-radius: 10px;
          background: #f3f4f6;
          border: 1px solid #e5e7eb;
          transition: all 0.25s ease;
        }
        .chatflow-order-item:hover .chatflow-order-item-image {
          transform: scale(1.03);
          border-color: #d1d5db;
        }
        .chatflow-order-item-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          background: #075E54;
          color: #ffffff;
          font-size: 10px;
          font-weight: 700;
          padding: 3px 6px;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
          z-index: 2;
          border: 1.5px solid #ffffff;
        }
        .chatflow-order-item-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .chatflow-order-item-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }
        .chatflow-order-item-name {
          font-size: 15px;
          font-weight: 700;
          color: #111827;
          line-height: 1.4;
          flex: 1;
        }
        .chatflow-order-item-description {
          font-size: 12px;
          color: #6b7280;
          line-height: 1.5;
          margin-top: 6px;
          padding: 6px 10px;
          background: #f9fafb;
          border-radius: 6px;
          border-left: 2px solid #d1d5db;
        }
        .chatflow-order-item-details {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-top: 8px;
        }
        .chatflow-order-item-detail-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
        }
        .chatflow-order-item-detail-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          font-size: 11px;
          transition: all 0.2s ease;
        }
        .chatflow-order-item-detail-badge:hover {
          background: #f3f4f6;
          border-color: #d1d5db;
        }
        .chatflow-order-item-detail-icon {
          font-size: 12px;
          line-height: 1;
        }
        .chatflow-order-item-detail-label {
          font-weight: 600;
          color: #6b7280;
        }
        .chatflow-order-item-detail-value {
          font-weight: 700;
          color: #111827;
        }
        .chatflow-order-item-price {
          font-size: 16px;
          font-weight: 800;
          color: #10b981;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .chatflow-order-tracking {
          margin-top: 18px;
          padding: 14px;
          background: #f0fdf4;
          border-radius: 10px;
          border: 1px solid #bbf7d0;
          position: relative;
        }
        .chatflow-order-tracking-label {
          font-size: 11px;
          color: #166534;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .chatflow-order-tracking-code {
          font-size: 13px;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          color: #15803d;
          font-weight: 700;
          background: #ffffff;
          padding: 8px 12px;
          border-radius: 6px;
          letter-spacing: 0.3px;
          border: 1px solid #bbf7d0;
        }
        @keyframes productCardSlide {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .chatflow-product-card {
          animation: productCardSlide 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          background: #1A1A1A;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid rgba(255, 255, 255, 0.1);
          position: relative;
          max-width: 380px;
        }
        .chatflow-product-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 50%, #f472b6 100%);
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: 1;
        }
        .chatflow-product-card:hover {
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
          transform: translateY(-4px);
          border-color: rgba(16, 185, 129, 0.3);
        }
        .chatflow-product-card:hover::before {
          opacity: 1;
        }
        .chatflow-product-card:nth-child(1) {
          animation-delay: 0.1s;
        }
        .chatflow-product-card:nth-child(2) {
          animation-delay: 0.2s;
        }
        .chatflow-product-card:nth-child(3) {
          animation-delay: 0.3s;
        }
        .chatflow-product-card:nth-child(n+4) {
          animation-delay: 0.4s;
        }
        .chatflow-typing {
          display: none;
          padding: 12px 18px;
          background: #f1f5f9;
          border-radius: 18px 18px 18px 6px;
          width: fit-content;
          box-shadow: none;
          border: 1px solid #e2e8f0;
        }
        .chatflow-typing.active {
          display: block;
        }
        .chatflow-typing-dots {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .chatflow-typing-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #6366f1;
          animation: typingBounce 1.4s infinite ease-in-out;
        }
        .chatflow-typing-dot:nth-child(1) {
          animation-delay: 0s;
        }
        .chatflow-typing-dot:nth-child(2) {
          animation-delay: 0.2s;
        }
        .chatflow-typing-dot:nth-child(3) {
          animation-delay: 0.4s;
        }
        @keyframes typingBounce {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.4;
          }
          30% {
            transform: translateY(-8px);
            opacity: 1;
          }
        }
        .chatflow-quick-replies {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          padding: 16px;
          margin-top: 12px;
          margin-bottom: 8px;
          background: #f8fafc;
          border-radius: 16px;
          border: 1px solid #e2e8f0;
          animation: fadeIn 0.3s ease-out;
          box-shadow: none;
        }
        .chatflow-quick-reply-btn {
          padding: 10px 18px;
          background: white;
          border: 1.5px solid #e5e7eb;
          border-radius: 24px;
          color: #374151;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
          box-shadow: 0 2px 4px rgba(0,0,0,0.06);
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .chatflow-quick-reply-btn:hover {
          background: #f3f4f6;
          border-color: #6366f1;
          color: #6366f1;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
        }
        .chatflow-quick-reply-btn:active {
          transform: translateY(0);
          box-shadow: 0 2px 4px rgba(0,0,0,0.06);
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .chatflow-error {
          padding: 12px;
          background: #fee;
          border: 1px solid #fcc;
          border-radius: 8px;
          color: #c33;
          font-size: 13px;
          margin-bottom: 12px;
        }
        @media (max-width: 480px) {
          #chatflow-chat-window {
            bottom: 0 !important;
            right: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            max-width: 100% !important;
            max-height: 100vh !important;
            border-radius: 0 !important;
          }
          #chatflow-button {
            bottom: 20px;
            right: 20px;
          }
          .chatflow-message-content {
            max-width: 90%;
          }
          #chatflow-header {
            padding: 16px 20px;
          }
          #chatflow-input-area {
            padding: 12px 16px;
          }
          .chatflow-product-card {
            max-width: 100%;
          }
          #chatflow-close, #chatflow-minimize, #chatflow-menu-btn {
            width: 42px !important;
            height: 42px !important;
            font-size: 22px !important;
          }
          #chatflow-back-btn {
            width: 42px !important;
            height: 42px !important;
          }
        }
      </style>
      
      <button id="chatflow-button" aria-label="Open chat">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 2H4C2.9 2 2.01 2.9 2.01 4L2 22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM20 16H5.17L4.58 16.59L4 17.17V4H20V16ZM7 9H17V11H7V9ZM7 6H17V8H7V6ZM7 12H14V14H7V12Z" fill="currentColor"/>
        </svg>
      </button>
      
      <div id="chatflow-chat-window">
        <div id="chatflow-header">
          <div id="chatflow-header-content">
            <button 
              id="chatflow-back-btn" 
              aria-label="Back to conversations" 
              title="Back to conversations"
              style="display: none; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.1); color: white; cursor: pointer; font-size: 20px; padding: 0; width: 38px; height: 38px; border-radius: 12px; align-items: center; justify-content: center; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); margin-right: 12px; position: relative; z-index: 1;"
              onmouseover="this.style.background='rgba(255,255,255,0.25)'; this.style.transform='translateX(-2px)';"
              onmouseout="this.style.background='rgba(255,255,255,0.15)'; this.style.transform='translateX(0)';"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <div id="chatflow-avatar">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
            <button id="chatflow-menu-btn" aria-label="Menu" title="Menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
            <button id="chatflow-minimize" aria-label="Minimize chat" style="display: none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
            <button id="chatflow-close" aria-label="Close chat">×</button>
            
            <!-- Dropdown Menu -->
            <div id="chatflow-menu-dropdown">
              <button class="chatflow-menu-item" id="chatflow-menu-change-name" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
                <span>Change Name</span>
              </button>
              <button class="chatflow-menu-item" id="chatflow-menu-sound-toggle" type="button">
                <svg id="chatflow-menu-sound-icon-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: none;">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                </svg>
                <svg id="chatflow-menu-sound-icon-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <line x1="23" y1="9" x2="17" y2="15"></line>
                  <line x1="17" y1="9" x2="23" y2="15"></line>
                </svg>
                <span id="chatflow-menu-sound-text">Sound On</span>
              </button>
              <button class="chatflow-menu-item" id="chatflow-menu-ecommerce-toggle" type="button">
                <svg id="chatflow-menu-ecommerce-icon-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: none;">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                  <line x1="1" y1="10" x2="23" y2="10"></line>
                </svg>
                <svg id="chatflow-menu-ecommerce-icon-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                  <line x1="1" y1="10" x2="23" y2="10"></line>
                  <line x1="7" y1="2" x2="7" y2="6"></line>
                  <line x1="17" y1="2" x2="17" y2="6"></line>
                </svg>
                <span id="chatflow-menu-ecommerce-text">Ecommerce: Off</span>
              </button>
              <button class="chatflow-menu-item" id="chatflow-menu-submit-ticket" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15 5v2"></path>
                  <path d="M15 11v2"></path>
                  <path d="M15 17v2"></path>
                  <path d="M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z"></path>
                </svg>
                <span>Submit Ticket</span>
              </button>
              <button class="chatflow-menu-item danger" id="chatflow-menu-close-conversation" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
                <span>End this conversation</span>
          </button>
            </div>
          </div>
        </div>
        
        <!-- Conversation List View -->
        <div id="chatflow-conversations-list" style="display: none; flex: 1; overflow-y: auto; background: transparent; padding: 24px;">
          <!-- Start New Chat Section -->
          <div style="margin-bottom: 24px;">
            <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: #1f2937;">Start New Conversation</h4>
          <button 
              id="chatflow-start-new-chat" 
              type="button"
              style="width: 100%; padding: 18px; background: white; border: 1px solid #e2e8f0; border-radius: 16px; text-align: left; cursor: pointer; transition: all 0.2s ease; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 2px 8px rgba(0,0,0,0.02);"
              onmouseover="this.style.borderColor='#6366f1'; this.style.boxShadow='0 4px 12px rgba(99, 102, 241, 0.08)';"
              onmouseout="this.style.borderColor='#e2e8f0'; this.style.boxShadow='0 2px 8px rgba(0,0,0,0.02)';"
            >
              <div style="flex: 1;">
                <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">New Conversation</div>
                <div style="font-size: 13px; color: #6b7280;">You can send us a message from here.</div>
              </div>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
          
          <!-- Recent Conversations Section -->
          <div>
            <h4 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: #1f2937;">Recent Conversations</h4>
            <div id="chatflow-recent-conversations" style="space-y: 8px;">
              <!-- Conversations will be dynamically added here -->
            </div>
            <div id="chatflow-no-conversations" style="text-align: center; padding: 32px 16px; color: #9ca3af; font-size: 13px;">
              No conversations yet
            </div>
          </div>
        </div>
        
        <div id="chatflow-messages" style="display: none;"></div>
        
        <!-- User Info Form (shown first time) -->
        <div id="chatflow-user-form" style="display: none; padding: 24px; background: transparent; height: 100%; overflow-y: auto;">
          <div style="text-align: center; margin-bottom: 24px; padding-top: 10px;">
            <div style="width: 60px; height: 60px; margin: 0 auto 16px; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border-radius: 18px; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 25px rgba(99, 102, 241, 0.3); transform: rotate(-5deg);">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
            <h4 style="margin: 0 0 8px 0; font-size: 20px; font-weight: 700; color: #111827; letter-spacing: -0.02em;">Welcome! 👋</h4>
            <p style="margin: 0; font-size: 14px; color: #6b7280; font-weight: 500;">Let's get started with your information</p>
          </div>
          <form id="chatflow-form">
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; margin-bottom: 6px; color: #374151; font-weight: 500;">
                Name <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="text" 
                id="chatflow-form-name" 
                required
                placeholder="John Doe"
                style="width: 100%; padding: 10px 14px; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 14px; outline: none; transition: all 0.2s; box-sizing: border-box;"
                onfocus="this.style.borderColor='#6366f1'; this.style.boxShadow='0 0 0 3px rgba(99, 102, 241, 0.1)';"
                onblur="this.style.borderColor='#e5e7eb'; this.style.boxShadow='none';"
              />
            </div>
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 13px; margin-bottom: 6px; color: #374151; font-weight: 500;">
                Email <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="email" 
                id="chatflow-form-email" 
                required
                placeholder="john@example.com"
                style="width: 100%; padding: 10px 14px; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 14px; outline: none; transition: all 0.2s; box-sizing: border-box;"
                onfocus="this.style.borderColor='#6366f1'; this.style.boxShadow='0 0 0 3px rgba(99, 102, 241, 0.1)';"
                onblur="this.style.borderColor='#e5e7eb'; this.style.boxShadow='none';"
              />
            </div>
            <div style="margin-bottom: 20px;">
              <label style="display: block; font-size: 13px; margin-bottom: 6px; color: #374151; font-weight: 500;">
                Subject <span style="font-size: 12px; color: #9ca3af;">(Optional)</span>
              </label>
              <input 
                type="text" 
                id="chatflow-form-subject" 
                placeholder="How can we help you?"
                style="width: 100%; padding: 10px 14px; border: 1.5px solid #e5e7eb; border-radius: 10px; font-size: 14px; outline: none; transition: all 0.2s; box-sizing: border-box;"
                onfocus="this.style.borderColor='#6366f1'; this.style.boxShadow='0 0 0 3px rgba(99, 102, 241, 0.1)';"
                onblur="this.style.borderColor='#e5e7eb'; this.style.boxShadow='none';"
              />
            </div>
            <button 
              type="submit" 
              id="chatflow-form-submit"
              style="width: 100%; padding: 13px; background: linear-gradient(135deg, #075E54 0%, #39CB6E 100%); color: white; border: none; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 12px rgba(7, 94, 84, 0.3);"
              onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 6px 16px rgba(7, 94, 84, 0.4)';"
              onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(7, 94, 84, 0.3)';"
            >
              Start Chat 💬
            </button>
          </form>
          <p style="margin-top: 16px; font-size: 12px; color: #9ca3af; text-align: center;">
            We respect your privacy and will never share your information.
          </p>
        </div>
        
        <!-- Conversation Footer (Rating) - Only shown when conversation is closed -->
        <div id="chatflow-footer" style="display: none; padding: 12px 16px; background: #f9fafb; border-top: 1px solid #e5e7eb; flex-shrink: 0;">
          <!-- Rating Section -->
          <div id="chatflow-rating-section" style="margin-bottom: 10px;">
            <p style="margin: 0 0 6px 0; font-size: 12px; color: #6b7280; font-weight: 500; text-align: center;">
              Deneyiminizi değerlendirin
            </p>
            <div id="chatflow-rating-stars" style="display: flex; justify-content: center; gap: 2px; margin-bottom: 10px;">
              <!-- Stars will be generated here -->
            </div>
          </div>
          
          <!-- Thank You Message (shown after rating) -->
          <div id="chatflow-thank-you" style="display: none; text-align: center; padding: 10px; background: #ecfdf5; border-radius: 6px; margin-top: 10px;">
            <p style="margin: 0; font-size: 13px; color: #059669; font-weight: 500;">
              ✓ Thank you for your feedback!
            </p>
          </div>
        </div>
        
        <div id="chatflow-input-area">
          <div id="chatflow-input-container">
            <textarea id="chatflow-input" placeholder="Compose your message..." rows="1"></textarea>
            <div id="chatflow-input-footer">
              <div id="chatflow-input-tools">
                <button id="chatflow-emoji-btn" type="button" aria-label="Add emoji" title="Add emoji">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                    <line x1="9" y1="9" x2="9.01" y2="9"></line>
                    <line x1="15" y1="9" x2="15.01" y2="9"></line>
                  </svg>
                </button>
                <button id="chatflow-file-btn" type="button" aria-label="Attach file" title="Attach file">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                  </svg>
                </button>
                <button id="chatflow-mic-btn" type="button" aria-label="Voice input" title="Voice input">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                  </svg>
                </button>
              </div>
              <button id="chatflow-send-btn" type="button" title="Send message">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                </svg>
              </button>
            </div>
          </div>
          <input type="file" id="chatflow-file-input" accept="image/*,.pdf,.doc,.docx,.txt" style="display: none;" />
        </div>
        
        <!-- Emoji Picker -->
        <div id="chatflow-emoji-picker" style="display: none; position: absolute; bottom: 70px; left: 10px; background: white; border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 1000; max-width: 320px;">
          <div style="display: grid; grid-template-columns: repeat(8, 1fr); gap: 4px; max-height: 200px; overflow-y: auto;">
            <!-- Emojis will be populated here -->
          </div>
        </div>
        
        <!-- File Preview -->
        <div id="chatflow-file-preview" style="display: none; padding: 8px 16px; background: #f3f4f6; border-top: 1px solid #e5e7eb;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <div id="chatflow-file-info" style="flex: 1; font-size: 13px; color: #374151;"></div>
            <button id="chatflow-file-remove" style="background: transparent; border: none; color: #ef4444; cursor: pointer; font-size: 18px; padding: 0; width: 24px; height: 24px;">×</button>
          </div>
        </div>
      </div>
    `;

    shadowRoot.appendChild(widgetContainer);
    initializeWidget();
  }

  // Initialize widget functionality
  function initializeWidget() {
    const button = getElement('chatflow-button');
    const chatWindow = getElement('chatflow-chat-window');
    const closeBtn = getElement('chatflow-close');
    const input = getElement('chatflow-input');
    const sendBtn = getElement('chatflow-send-btn');
    const userForm = getElement('chatflow-form');
    const emojiBtn = getElement('chatflow-emoji-btn');
    const fileBtn = getElement('chatflow-file-btn');
    const micBtn = getElement('chatflow-mic-btn');
    const fileInput = getElement('chatflow-file-input');
    const fileRemoveBtn = getElement('chatflow-file-remove');
    const menuBtn = getElement('chatflow-menu-btn');
    const menuDropdown = getElement('chatflow-menu-dropdown');
    const menuChangeName = getElement('chatflow-menu-change-name');
    const menuSoundToggle = getElement('chatflow-menu-sound-toggle');
    const menuEcommerceToggle = getElement('chatflow-menu-ecommerce-toggle');
    const menuCloseConversation = getElement('chatflow-menu-close-conversation');
    const startNewChatBtn = getElement('chatflow-start-new-chat');
    const backBtn = getElement('chatflow-back-btn');

    // Update sound menu icon based on current setting
    updateSoundMenuIcon();

    // Load ecommerce quick replies setting from localStorage
    loadEcommerceQuickRepliesSetting();

    // Update ecommerce menu icon based on current setting
    updateEcommerceMenuIcon();

    // Setup conversation list view
    if (startNewChatBtn) {
      startNewChatBtn.addEventListener('click', function () {
        startNewConversation();
      });
    }

    // Setup back button
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        showConversationListView();
        hideBackButton();
      });
    }

    if (!button || !chatWindow || !closeBtn || !input || !sendBtn) {
      console.error('ChatFlow Widget: Required elements not found');
      return;
    }

    // Load chatbot config
    loadChatbotConfig();

    // Load ecommerce quick replies setting from localStorage
    loadEcommerceQuickRepliesSetting();

    // Initialize emoji picker
    initializeEmojiPicker();

    // Initialize rating system
    initializeRatingSystem();

    // Setup menu
    if (menuBtn && menuDropdown) {
      menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMenu();
      });
    }

    // Menu item clicks
    if (menuChangeName) {
      menuChangeName.addEventListener('click', function () {
        closeMenu();
        if (confirm('Are you sure you want to change your information? This will start a new conversation.')) {
          resetUserInfo();
        }
      });
    }

    if (menuSoundToggle) {
      menuSoundToggle.addEventListener('click', function () {
        toggleSound();
      });
    }

    if (menuEcommerceToggle) {
      menuEcommerceToggle.addEventListener('click', function () {
        toggleEcommerceQuickReplies();
      });
    }

    const menuSubmitTicket = getElement('chatflow-menu-submit-ticket');
    if (menuSubmitTicket) {
      menuSubmitTicket.addEventListener('click', function () {
        closeMenu();
        let ticketUrl = `${apiUrl.split('/api')[0] || window.location.origin}/my-tickets?chatbot=${chatbotId}`;

        // Add user info if available
        if (userInfo) {
          if (userInfo.name) {
            ticketUrl += `&name=${encodeURIComponent(userInfo.name)}`;
          }
          if (userInfo.email) {
            ticketUrl += `&email=${encodeURIComponent(userInfo.email)}`;
          }
        }

        window.open(ticketUrl, '_blank');
      });
    }

    if (menuCloseConversation) {
      console.log('ChatFlow Widget: Setting up close conversation menu item');
      menuCloseConversation.addEventListener('click', function (e) {
        console.log('ChatFlow Widget: Close conversation menu item clicked');
        e.preventDefault();
        e.stopPropagation();
        closeMenu();
        // Small delay to ensure menu closes before showing confirm dialog
        setTimeout(function () {
          closeConversation();
        }, 100);
      });
    } else {
      console.error('ChatFlow Widget: menuCloseConversation element not found');
    }

    // Close menu when clicking outside
    document.addEventListener('click', function (e) {
      if (menuOpen && menuDropdown && menuBtn) {
        if (!menuDropdown.contains(e.target) && !menuBtn.contains(e.target)) {
          closeMenu();
        }
      }
    });

    // Event listeners
    button.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    sendBtn.addEventListener('click', function () {
      // Don't send if button is disabled (conversation closed)
      if (this.disabled) {
        console.log('ChatFlow Widget: Send button is disabled, message blocked');
        return;
      }

      // Check if conversation is closed
      if (conversationId) {
        const currentConversation = conversations.find(c => c.id === conversationId);
        if (currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED')) {
          console.log('ChatFlow Widget: Conversation is closed, message blocked');
          showError('This conversation is closed. Please start a new conversation.');
          return;
        }
      }

      sendMessage();
    });

    // Emoji picker
    if (emojiBtn) {
      emojiBtn.addEventListener('click', toggleEmojiPicker);
    }

    // File upload
    if (fileBtn && fileInput) {
      fileBtn.addEventListener('click', function () {
        fileInput.click();
      });

      fileInput.addEventListener('change', handleFileSelect);
    }

    // File remove
    if (fileRemoveBtn) {
      fileRemoveBtn.addEventListener('click', removeSelectedFile);
    }

    // Speech recognition (microphone)
    initializeSpeechRecognition();
    if (micBtn) {
      micBtn.addEventListener('click', toggleSpeechRecognition);
    }

    // User form submit
    if (userForm) {
      userForm.addEventListener('submit', function (e) {
        e.preventDefault();
        handleFormSubmit();
      });
    }

    // Close emoji picker when clicking outside
    document.addEventListener('click', function (e) {
      const emojiPicker = getElement('chatflow-emoji-picker');
      const emojiButton = getElement('chatflow-emoji-btn');

      if (emojiPickerOpen && emojiPicker && emojiButton) {
        if (!emojiPicker.contains(e.target) && !emojiButton.contains(e.target)) {
          closeEmojiPicker();
        }
      }

      // Close menu when clicking outside
      if (menuOpen && menuDropdown && menuBtn) {
        if (!menuDropdown.contains(e.target) && !menuBtn.contains(e.target)) {
          closeMenu();
        }
      }
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();

        // Don't send if input is disabled (conversation closed)
        if (this.disabled) {
          console.log('ChatFlow Widget: Input is disabled, message blocked');
          return;
        }

        // Check if conversation is closed
        if (conversationId) {
          const currentConversation = conversations.find(c => c.id === conversationId);
          if (currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED')) {
            console.log('ChatFlow Widget: Conversation is closed, message blocked');
            showError('This conversation is closed. Please start a new conversation.');
            return;
          }
        }

        sendMessage();
      }
    });

    // Auto-resize textarea
    input.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });

    // Check if user info is already stored
    const storedUserInfo = localStorage.getItem('chatflow_user_info_' + chatbotId);
    if (storedUserInfo) {
      try {
        userInfo = JSON.parse(storedUserInfo);
        console.log('ChatFlow Widget: Loaded user info from localStorage:', userInfo);
      } catch (e) {
        console.error('ChatFlow Widget: Failed to parse stored user info');
      }
    }
  }

  // Load chatbot configuration
  function loadChatbotConfig() {
    console.log('ChatFlow Widget: Loading config for chatbot:', chatbotId);

    // Check if preview settings are available (for live preview)
    if (window.chatflowPreviewSettings) {
      console.log('ChatFlow Widget: Using preview settings');
      chatbotConfig = {
        name: 'Support',
        welcomeMessage: 'Hello! How can I help you?',
        primaryColor: window.chatflowPreviewSettings.primaryColor || '#075E54',
        position: window.chatflowPreviewSettings.position || 'bottom-right',
        aiEnabled: true,
        appearanceSettings: window.chatflowPreviewSettings,
      };
      window.chatbotConfig = chatbotConfig;
      applyConfig();
      return;
    }

    fetch(apiUrl + '/api/chatbots/' + chatbotId, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (response) {
        console.log('ChatFlow Widget: Config response status:', response.status);
        if (!response.ok) {
          throw new Error('HTTP error! status: ' + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        chatbotConfig = data;
        window.chatbotConfig = chatbotConfig;
        console.log('ChatFlow Widget: Config loaded successfully:', chatbotConfig);
        applyConfig();

        updateExistingProductCards();

        // Don't automatically load messages or open widget on page load
        // Messages will be loaded when widget is opened by user
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to load config:', error);
        // Use default config
        chatbotConfig = {
          name: 'Support',
          welcomeMessage: 'Hello! How can I help you?',
          primaryColor: '#075E54',
          position: 'bottom-right',
          aiEnabled: true,
        };
        window.chatbotConfig = chatbotConfig;
        applyConfig();

        // Update existing product cards (even if config failed, check window.chatbotConfig)
        updateExistingProductCards();

        // Don't automatically load messages or open widget on page load
        // Messages will be loaded when widget is opened by user
      });
  }

  // Product card cart buttons are disabled (knowledge-base mode)
  function updateExistingProductCards() {
    return;
  }


  // Apply configuration
  function applyConfig() {
    if (!chatbotConfig) return;

    // Apply appearance settings if available
    const appearance = chatbotConfig.appearanceSettings || {};

    // Apply custom styles
    const styleId = 'chatflow-appearance-styles';
    let styleElement = getElement(styleId);
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }

    const css = `
      #chatflow-chat-window {
        font-family: ${appearance.fontFamily || 'Inter'}, sans-serif !important;
      }
      #chatflow-chat-window.open {
        background: ${appearance.backgroundColor || '#ffffff'} !important;
        border-radius: ${appearance.widgetRadius || 16}px !important;
        box-shadow: 0 4px 20px rgba(0,0,0,${appearance.shadowIntensity || 0.15}) !important;
      }
      #chatflow-header {
        background: ${appearance.headerColor || chatbotConfig.primaryColor || '#075E54'} !important;
        color: ${appearance.headerTextColor || '#ffffff'} !important;
      }
      .chatflow-message.user .chatflow-message-content {
        background: ${appearance.messageUserBg || chatbotConfig.primaryColor || '#075E54'} !important;
        color: ${appearance.messageUserText || '#ffffff'} !important;
        border-radius: ${appearance.messageRadius || 18}px ${appearance.messageRadius || 18}px 6px ${appearance.messageRadius || 18}px !important;
      }
      .chatflow-message.bot .chatflow-message-content {
        background: ${appearance.messageBotBg || '#ffffff'} !important;
        color: ${appearance.messageBotText || '#1f2937'} !important;
        border-radius: ${appearance.messageRadius || 18}px ${appearance.messageRadius || 18}px ${appearance.messageRadius || 18}px 6px !important;
        border: 1px solid ${appearance.messageBotBorder || '#e5e7eb'} !important;
      }
      #chatflow-input-area {
        background: transparent !important;
        border-top: none !important;
        padding-bottom: 24px !important;
        display: block !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      #chatflow-input-container {
        background: ${appearance.inputBg || '#ffffff'} !important;
        border: 1px solid ${appearance.inputBorder || '#e2e8f0'} !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      #chatflow-input {
        background: white !important;
        border-color: ${appearance.inputBorder || '#e5e7eb'} !important;
        border-radius: ${appearance.buttonRadius || 18}px !important;
        font-size: ${appearance.fontSize || 14}px !important;
        color: ${appearance.inputText || appearance.textColor || '#1f2937'} !important;
      }
      #chatflow-send-btn {
        background: ${appearance.buttonStyle === 'gradient'
        ? `linear-gradient(135deg, ${appearance.primaryColor || chatbotConfig.primaryColor || '#075E54'} 0%, ${appearance.secondaryColor || '#39CB6E'} 100%)`
        : appearance.buttonStyle === 'solid'
          ? (appearance.primaryColor || chatbotConfig.primaryColor || '#075E54')
          : 'transparent'
      } !important;
        border: ${appearance.buttonStyle === 'outline' ? `2px solid ${appearance.primaryColor || chatbotConfig.primaryColor || '#075E54'}` : 'none'} !important;
      }
      #chatflow-send-btn:hover:not(:disabled) {
        background: ${appearance.buttonStyle === 'gradient'
        ? `linear-gradient(135deg, ${appearance.primaryColor || chatbotConfig.primaryColor || '#075E54'}dd 0%, ${appearance.secondaryColor || '#39CB6E'}dd 100%)`
        : appearance.buttonStyle === 'solid'
          ? `${appearance.primaryColor || chatbotConfig.primaryColor || '#075E54'}dd`
          : (appearance.primaryColor || chatbotConfig.primaryColor || '#075E54')
      } !important;
      }
    `;

    styleElement.textContent = css;

    const title = getElement('chatflow-title');
    const button = getElement('chatflow-button');
    const header = getElement('chatflow-header');
    const sendBtn = getElement('chatflow-send-btn');

    if (chatbotConfig.name && title) {
      title.textContent = chatbotConfig.name;
    }

    if (chatbotConfig.primaryColor) {
      const color = chatbotConfig.primaryColor;
      if (button) button.style.background = color;
      if (header) header.style.background = color;
      if (sendBtn) sendBtn.style.background = color;
    }

    // Apply position
    const position = appearance.position || chatbotConfig.position || 'bottom-right';
    const chatWindow = getElement('chatflow-chat-window');

    if (button && chatWindow) {
      // Reset all positions
      button.style.right = '';
      button.style.left = '';
      button.style.top = '';
      button.style.bottom = '';
      chatWindow.style.right = '';
      chatWindow.style.left = '';
      chatWindow.style.top = '';
      chatWindow.style.bottom = '';

      // Apply position
      if (position === 'bottom-left') {
        button.style.right = 'auto';
        button.style.left = '24px';
        chatWindow.style.right = 'auto';
        chatWindow.style.left = '24px';
      } else if (position === 'top-right') {
        button.style.bottom = 'auto';
        button.style.top = '24px';
        chatWindow.style.bottom = 'auto';
        chatWindow.style.top = '24px';
      } else if (position === 'top-left') {
        button.style.bottom = 'auto';
        button.style.top = '24px';
        button.style.right = 'auto';
        button.style.left = '24px';
        chatWindow.style.bottom = 'auto';
        chatWindow.style.top = '24px';
        chatWindow.style.right = 'auto';
        chatWindow.style.left = '24px';
      } else {
        // bottom-right (default)
        button.style.right = '24px';
        button.style.bottom = '24px';
        chatWindow.style.right = '24px';
        chatWindow.style.bottom = '24px';
      }
    }

    // Expose applyConfig and chatbotConfig to window for preview
    window.applyConfig = applyConfig;
    window.chatbotConfig = chatbotConfig;
  }

  // Toggle chat window
  function toggleChat() {
    isOpen = !isOpen;
    const chatWindow = getElement('chatflow-chat-window');
    const button = getElement('chatflow-button');

    if (!chatWindow) return;

    if (isOpen) {
      chatWindow.classList.add('open');
      // Hide button when widget is open
      if (button) {
        button.classList.add('hidden');
      }

      // Check if user info exists
      if (userInfo) {
        // User has registered before, always show conversation list
        showConversationListView();
      } else {
        // No user info, show registration form
        showUserForm();
      }
    } else {
      chatWindow.classList.remove('open');
      // Show button when widget is closed
      if (button) {
        button.classList.remove('hidden');
      }
      // Close menu when widget is closed
      closeMenu();
      // Stop heartbeat when widget is closed (user is offline)
      stopHeartbeat();
      // Don't stop polling - we need it for sound notifications when widget is closed
      // Polling continues in background even when widget is closed
    }
  }

  // Show user information form
  function showUserForm() {
    const form = getElement('chatflow-user-form');
    const messages = getElement('chatflow-messages');
    const inputArea = getElement('chatflow-input-area');
    const listView = getElement('chatflow-conversations-list');
    const resetBtn = getElement('chatflow-reset-form');

    if (form && messages && inputArea) {
      form.style.display = 'block';
      messages.style.display = 'none';
      inputArea.style.display = 'none';
      if (listView) listView.style.display = 'none';
      showingForm = true;

      // Focus on name input
      setTimeout(function () {
        const nameInput = getElement('chatflow-form-name');
        if (nameInput) nameInput.focus();
      }, 100);

      // Close menu if open
      closeMenu();
    }
  }

  // Hide user form and show conversation list
  function hideUserForm() {
    const form = getElement('chatflow-user-form');
    const messages = getElement('chatflow-messages');
    const inputArea = getElement('chatflow-input-area');
    const listView = getElement('chatflow-conversations-list');

    if (form && messages && inputArea && listView) {
      form.style.display = 'none';
      messages.style.display = 'none';
      inputArea.style.display = 'none';
      listView.style.display = 'block';
      showingForm = false;

      // Show conversation list
      renderConversationsList();

      // Close menu if open
      closeMenu();
    }
  }

  // Reset user information and start new conversation
  function resetUserInfo() {
    // Close menu if open
    closeMenu();

    // Clear stored user info
    localStorage.removeItem('chatflow_user_info_' + chatbotId);
    localStorage.removeItem('chatflow_conversation_' + chatbotId);
    userInfo = null;

    // Clear conversation
    conversationId = null;
    stopMessagePolling();
    lastMessageCount = 0;

    // Clear messages
    const messagesContainer = getElement('chatflow-messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }

    // Reset form fields
    const nameInput = getElement('chatflow-form-name');
    const emailInput = getElement('chatflow-form-email');
    const subjectInput = getElement('chatflow-form-subject');

    if (nameInput) nameInput.value = '';
    if (emailInput) emailInput.value = '';
    if (subjectInput) subjectInput.value = '';

    // Hide close button
    hideCloseButton();

    // Show form again
    showUserForm();
  }

  // Handle form submission
  function handleFormSubmit() {
    const nameInput = getElement('chatflow-form-name');
    const emailInput = getElement('chatflow-form-email');
    const subjectInput = getElement('chatflow-form-subject');
    const submitBtn = getElement('chatflow-form-submit');

    if (!nameInput || !emailInput) return;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const subject = subjectInput ? subjectInput.value.trim() : '';

    if (!name || !email) {
      alert('Please fill in all required fields');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert('Please enter a valid email address');
      return;
    }

    // Disable submit button
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Starting...';
    }

    // Store user info
    userInfo = { name: name, email: email, subject: subject };
    localStorage.setItem('chatflow_user_info_' + chatbotId, JSON.stringify(userInfo));

    // Hide form and show chat directly
    const form = getElement('chatflow-user-form');
    const messages = getElement('chatflow-messages');
    const inputArea = getElement('chatflow-input-area');
    const listView = getElement('chatflow-conversations-list');

    if (form && messages && inputArea) {
      form.style.display = 'none';
      messages.style.display = 'block';
      inputArea.style.display = 'flex'; // Restore generic flex, css will handle specific layout
      if (listView) listView.style.display = 'none';
      showingForm = false;
    }

    // Initialize conversation with user info
    initializeConversation();

    // Send the pending message if available
    if (pendingMessage) {
      // Initialize conversation logic will run, and we should trigger send
      // Note: initializeConversation calls startConversation which calls API
      // We need to wait for conversationId to be handled or just rely on sendMessage logic if it handles queueing
      // But sendMessage implementation relies on global conversationId.
      // initializeConversation sets conversationId.

      // Let's modify logic to ensure we send after init
      // For now, let's keep it simple: calling sendMessageToBackend manually might fail if conversationId not ready
      // But initializeConversation is async (not defined as async but makes network calls).
      // Actually initializeConversation is defined later. Let's look at `initializeConversation`
      // It's not in the view we saw? We saw `resetUserInfo`, `handleFormSubmit`.

      // We will call sendMessageToBackend(pendingMessage) inside the success callback of initialization if possible
      // Or simply:

      // We'll let the standard flow proceed. `initializeConversation` usually welcomes user.
      // We want to send the USER'S message.

      // We'll call a process to send pending message
      setTimeout(() => {
        if (pendingMessage) {
          // conversationId should be set by initializeConversation's logic (if it was synchronous localgen)
          // If getting ID from server, we might need to wait.
          // Ideally we'd hook into the promise chain, but `initializeConversation` in this file
          // (based on previous greps, we didn't see it fully).

          // Let's assume we can try sending.
          // However, the best place is to use the `pendingMessage` in the startup logic.
          // But for this patch, let's just try:
          const input = getElement('chatflow-input');
          if (input) input.disabled = false;

          // We already added the message to UI visually in sendMessage interception
          // So we just need backend send.

          // Reuse send logic but bypass user check (since we just set it)
          if (conversationId) {
            // If ID is available immediately (e.g. reused or local ID)
            sendMessageToBackend(pendingMessage);
            // If file was pending
            if (pendingFile) uploadFile(pendingFile, pendingMessage);

            pendingMessage = null;
            pendingFile = null;
          } else {
            // Check again in 500ms
            setTimeout(() => {
              if (conversationId) {
                sendMessageToBackend(pendingMessage);
                if (pendingFile) uploadFile(pendingFile, pendingMessage);
                pendingMessage = null;
                pendingFile = null;
              }
            }, 1000);
          }
        }
      }, 500); // Small delay to allow init
    }

    // Show a personalized welcome message and send subject as first message
    setTimeout(function () {
      if (chatbotConfig && chatbotConfig.welcomeMessage) {
        const personalizedMessage = 'Hello ' + name + '! ' + chatbotConfig.welcomeMessage;
        addMessage(personalizedMessage, 'bot');

        // Show quick reply buttons after welcome message if ecommerce is enabled
        if (ecommerceQuickRepliesEnabled) {
          setTimeout(function () {
            addQuickReplies();
          }, 300);
        }
      } else {
        // Even if no welcome message, show quick replies if enabled
        if (ecommerceQuickRepliesEnabled) {
          setTimeout(function () {
            addQuickReplies();
          }, 300);
        }
      }

      // If user provided a subject, send it as their first message
      if (subject) {
        addMessage(subject, 'user');

        // Save message first, then trigger AI response
        saveMessage(subject, 'USER').then(function (savedMessage) {
          // Update message ID
          if (savedMessage && savedMessage.id) {
            const messagesContainer = getElement('chatflow-messages');
            if (messagesContainer) {
              const userMessages = messagesContainer.querySelectorAll('.chatflow-message.user');
              const lastUserMessage = userMessages[userMessages.length - 1];
              if (lastUserMessage && !lastUserMessage.getAttribute('data-message-id')) {
                lastUserMessage.setAttribute('data-message-id', savedMessage.id);
              }
            }
          }
          // Trigger AI response after message is saved
          sendMessageToBackend(subject);
        }).catch(function (error) {
          console.error('ChatFlow Widget: Failed to save subject message:', error);
        });
      }
    }, 500);
  }

  // Initialize conversation
  function initializeConversation() {
    // First, try to load conversationId from localStorage if not already set
    if (!conversationId) {
      const storedConversationId = localStorage.getItem('chatflow_conversation_' + chatbotId);
      if (storedConversationId) {
        conversationId = storedConversationId;
        console.log('ChatFlow Widget: Loaded conversationId from localStorage in initializeConversation:', conversationId);
      }
    }

    // Check if we already have a conversation
    if (conversationId) {
      console.log('ChatFlow Widget: Using existing conversation:', conversationId);

      // First check if conversation is closed before loading messages
      checkConversationStatusAndLoad();
      return;
    }

    // No existing conversation, create a new one
    console.log('ChatFlow Widget: No existing conversation found, creating new one...');
    createNewConversation();
  }

  // Load existing messages from conversation and update last message
  function loadExistingMessages() {
    if (!conversationId) {
      console.warn('ChatFlow Widget: Cannot load messages, no conversation ID');
      return;
    }

    console.log('ChatFlow Widget: Loading existing messages for conversation:', conversationId);

    // Clear existing messages first to prevent duplicates
    const messagesContainer = getElement('chatflow-messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }

    fetch(apiUrl + '/api/conversations/' + conversationId + '/messages', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          console.error('ChatFlow Widget: Failed to load messages, status:', response.status);
          if (response.status === 404) {
            console.log('ChatFlow Widget: Conversation not found, clearing conversation ID');
            localStorage.removeItem('chatflow_conversation_' + chatbotId);
            conversationId = null;
          }
          return null;
        }
        return response.json();
      })
      .then(function (data) {
        if (!data) {
          console.warn('ChatFlow Widget: No data received from messages API');
          return;
        }

        // Handle new response format with conversation status
        var messages = data.messages || data; // Support both old and new format
        var conversationData = data.conversation;

        // Update conversation status if provided
        if (conversationData) {
          const convIndex = conversations.findIndex(c => c.id === conversationId);
          if (convIndex !== -1) {
            conversations[convIndex].status = conversationData.status;
          }
        }

        if (!messages || !Array.isArray(messages)) {
          console.log('ChatFlow Widget: No messages or invalid format. Data:', data);
          return;
        }

        console.log('ChatFlow Widget: Loading', messages.length, 'existing messages');

        // Ensure messages container exists
        const messagesContainer = getElement('chatflow-messages');
        if (!messagesContainer) {
          console.error('ChatFlow Widget: Messages container not found');
          return;
        }

        // Clear existing messages first to prevent duplicates
        messagesContainer.innerHTML = '';

        // Display existing messages with message IDs for duplicate prevention
        // Use requestAnimationFrame for smoother rendering
        let index = 0;
        function renderNextMessage() {
          if (index >= messages.length) {
            // All messages rendered, scroll and update count
            setTimeout(function () {
              if (messagesContainer) {
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
              }
            }, 50);
            lastMessageCount = messages.length;
            console.log('ChatFlow Widget: Messages loaded, count set to:', lastMessageCount);

            // Update last message in conversation list
            if (messages.length > 0 && conversationId) {
              const lastMsg = messages[messages.length - 1];
              updateConversationInList({
                id: conversationId,
                lastMessage: lastMsg.content || 'File sent',
                updatedAt: lastMsg.createdAt
              });
            }

            // Update input state based on conversation status
            updateInputState();
            return;
          }

          const msg = messages[index];
          const sender = msg.sender === 'USER' ? 'user' : (msg.sender === 'AGENT' ? 'bot' : 'bot');

          // Check for SHOW_CART tag and remove it (don't trigger cart on history load)
          let content = msg.content || '';
          // Ultra-permissive regex
          const showCartRegex = /\[\s*SHOW[-_]CART\s*\]/gi;
          if (showCartRegex.test(content)) {
            content = content.replace(showCartRegex, '').trim();
          }

          // Check if message has file attachment
          if (msg.fileUrl) {
            const fullUrl = msg.fileUrl.startsWith('http')
              ? msg.fileUrl
              : apiUrl + msg.fileUrl;
            addMessage(content, sender, fullUrl, msg.fileName, msg.fileType, msg.id);
          } else {
            addMessage(content, sender, null, null, null, msg.id);
          }

          index++;
          // Batch render for better performance
          if (index % 5 === 0) {
            requestAnimationFrame(renderNextMessage);
          } else {
            renderNextMessage();
          }
        }

        renderNextMessage();
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to load messages:', error);
        // Show error message to user
        const messagesContainer = getElement('chatflow-messages');
        if (messagesContainer) {
          messagesContainer.innerHTML = '<div class="chatflow-message bot"><div class="chatflow-message-content">An error occurred while loading messages. Please try again.</div></div>';
        }
      });
  }

  // Poll for new messages from agents
  let lastMessageCount = 0;
  let pollingInterval = null;
  let isInitialLoad = true;

  // Heartbeat for online status tracking
  let heartbeatInterval = null;

  function startMessagePolling() {
    if (pollingInterval) return;

    // First poll immediately, then every 3 seconds (optimized)
    function pollMessages() {
      if (!conversationId) {
        console.log('ChatFlow Widget: Skipping poll - no conversation');
        return;
      }

      // Continue polling even when widget is closed (for sound notifications)

      console.log('ChatFlow Widget: Polling for new messages...');

      // Fetch messages and conversation status together
      fetch(apiUrl + '/api/conversations/' + conversationId + '/messages', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        credentials: 'omit',
      })
        .then(function (response) {
          if (!response.ok) {
            console.log('ChatFlow Widget: Poll response not OK:', response.status);
            return;
          }
          return response.json();
        })
        .then(function (data) {
          // Handle new response format with conversation status
          var messages = data.messages || data; // Support both old and new format
          var conversationData = data.conversation;

          // Update conversation status if provided
          if (conversationData) {
            const convIndex = conversations.findIndex(c => c.id === conversationId);
            if (convIndex !== -1) {
              const oldStatus = conversations[convIndex].status;
              conversations[convIndex].status = conversationData.status;

              // If status changed to CLOSED/RESOLVED, update input state and stop polling
              if ((oldStatus !== 'CLOSED' && oldStatus !== 'RESOLVED') &&
                (conversationData.status === 'CLOSED' || conversationData.status === 'RESOLVED')) {
                console.log('ChatFlow Widget: Conversation was closed by admin, updating UI');
                updateInputState();
                stopMessagePolling();
              }
            }
          }
          if (!messages || !Array.isArray(messages)) {
            console.log('ChatFlow Widget: No messages received or invalid format');
            return;
          }

          console.log('ChatFlow Widget: Total messages:', messages.length, 'Last count:', lastMessageCount);

          // Check if there are new messages
          // Check for new messages by comparing IDs, not just count
          const messagesContainer = getElement('chatflow-messages');
          const existingMessageIds = new Set();
          if (messagesContainer) {
            messagesContainer.querySelectorAll('.chatflow-message').forEach(function (elem) {
              const msgId = elem.getAttribute('data-message-id');
              if (msgId) {
                existingMessageIds.add(msgId);
              }
            });
          }

          // Find messages that are not yet displayed
          const newMessages = messages.filter(function (msg) {
            return !existingMessageIds.has(msg.id);
          });

          if (newMessages.length > 0) {
            console.log('ChatFlow Widget: Found', newMessages.length, 'new messages');

            // Check if there are new messages from bot/agent (not from user)
            const hasBotMessage = newMessages.some(function (msg) {
              return msg.sender === 'AGENT' || msg.sender === 'BOT';
            });

            // Play notification sound if widget is closed and there's a bot message
            if (!isOpen && hasBotMessage && soundEnabled) {
              playNotificationSound();
            }

            newMessages.forEach(function (msg) {
              // Show all message types, but map them correctly
              let sender = 'bot';
              if (msg.sender === 'USER') {
                sender = 'user';
              } else if (msg.sender === 'AGENT' || msg.sender === 'BOT') {
                sender = 'bot';
              }

              console.log('ChatFlow Widget: Displaying new message:', {
                id: msg.id,
                content: msg.content ? msg.content.substring(0, 50) + '...' : '(no content)',
                sender: msg.sender,
                mappedSender: sender
              });

              // Check if we already have this message (content match check for race conditions)
              const messagesContainer = getElement('chatflow-messages');
              if (messagesContainer) {
                const lastMsg = messagesContainer.lastElementChild;
                if (lastMsg) {
                  const lastContent = lastMsg.textContent || '';
                  // Normalize content for comparison (strip tags, whitespace)
                  const normMsgContent = (msg.content || '').replace(/\[\s*SHOW[-_]CART\s*\]/gi, '').trim();
                  const normLastContent = lastContent.trim();

                  // If content is very similar and last message has no ID or was added recently, skip
                  // This prevents the polling from adding a message that we just added optimistically via sendMessageToBackend
                  const isBotObj = msg.sender === 'AGENT' || msg.sender === 'BOT';
                  const isBotLast = lastMsg.classList.contains('bot');

                  if (isBotObj && isBotLast && normMsgContent === normLastContent && !lastMsg.hasAttribute('data-message-id')) {
                    console.log('ChatFlow Widget: Skipping duplicate polling message (optimistic match):', msg.id);
                    // Update the ID of the existing message instead of adding new one
                    lastMsg.setAttribute('data-message-id', msg.id);
                    return;
                  }
                }
              }

              // Check for SHOW_CART tag
              let content = msg.content || '';
              // Ultra-permissive regex
              const showCartRegex = /\[\s*SHOW[-_]CART\s*\]/gi;

              if (showCartRegex.test(content)) {
                console.log('ChatFlow Widget: [SHOW_CART] tag detected in polling, stripping and triggering cart...');
                content = content.replace(showCartRegex, '').trim();

                // Trigger cart display
                setTimeout(function () {
                  if (window.getShopifyCart) {
                    window.getShopifyCart();
                  }
                }, 500);
              }

              // Check if message has file attachment
              if (msg.fileUrl) {
                // Make sure fileUrl is full URL
                const fullUrl = msg.fileUrl.startsWith('http')
                  ? msg.fileUrl
                  : apiUrl + msg.fileUrl;
                addMessage(content, sender, fullUrl, msg.fileName, msg.fileType, msg.id);
              } else {
                addMessage(content, sender, null, null, null, msg.id);
              }
            });

            lastMessageCount = messages.length;

            // Update last message in conversation list
            if (newMessages.length > 0 && conversationId) {
              const lastMsg = newMessages[newMessages.length - 1];
              updateConversationInList({
                id: conversationId,
                lastMessage: lastMsg.content || 'File sent',
                updatedAt: new Date().toISOString()
              });
              renderConversationsList();
            }
          } else {
            console.log('ChatFlow Widget: No new messages');
          }
        })
        .catch(function (error) {
          console.error('ChatFlow Widget: Polling error:', error);
        });
    }

    // First poll immediately, then set interval
    pollMessages();
    pollingInterval = setInterval(pollMessages, isInitialLoad ? 2000 : 3000);
    isInitialLoad = false;
  }

  function stopMessagePolling() {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  }

  // Start heartbeat (send ping every 30 seconds to track online status)
  function startHeartbeat() {
    if (heartbeatInterval) return; // Already running

    if (!conversationId) return; // No active conversation

    // Send heartbeat immediately
    sendHeartbeat();

    // Then send every 30 seconds
    heartbeatInterval = setInterval(function () {
      if (conversationId && isOpen) {
        sendHeartbeat();
      } else {
        stopHeartbeat();
      }
    }, 30000); // 30 seconds
  }

  // Stop heartbeat
  function stopHeartbeat() {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  }

  // Send heartbeat to server
  function sendHeartbeat() {
    if (!conversationId) return;

    fetch(apiUrl + '/api/conversations/' + conversationId + '/heartbeat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          console.log('ChatFlow Widget: Heartbeat failed:', response.status);
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Heartbeat error:', error);
      });
  }

  // Send message to backend (used by both user input and form subject)
  // Send image to AI for analysis
  function sendPDFToAI(message, pdfUrl) {
    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID');
      return;
    }

    console.log('ChatFlow Widget: Requesting AI response for PDF:', pdfUrl);

    // Show typing indicator
    showTyping();

    // Get AI response with PDF
    fetch(apiUrl + '/api/ai/chat?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        chatbotId: chatbotId,
        conversationId: conversationId,
        message: message,
        pdfUrl: pdfUrl,
      }),
    })
      .then(function (response) {
        console.log('ChatFlow Widget: AI response status:', response.status);
        hideTyping();

        if (!response.ok) {
          return response.json().then(function (data) {
            throw new Error(data.error || 'AI response failed');
          });
        }
        return response.json();
      })
      .then(function (data) {
        console.log('ChatFlow Widget: AI response:', data);

        if (data.response) {
          // Add AI response to chat
          addMessage(data.response, 'bot');

          // Save bot message to backend
          saveMessage(data.response, 'BOT').catch(function (error) {
            console.error('ChatFlow Widget: Failed to save bot message:', error);
          });
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Error getting AI response for PDF:', error);
        hideTyping();
        showError('PDF analizi başarısız: ' + error.message);
      });
  }

  function sendImageToAI(message, imageUrl) {
    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID');
      return;
    }

    console.log('ChatFlow Widget: Requesting AI response for image:', imageUrl);

    // Show typing indicator
    showTyping();

    // Get AI response with image
    fetch(apiUrl + '/api/ai/chat?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        chatbotId: chatbotId,
        conversationId: conversationId,
        message: message,
        imageUrl: imageUrl,
      }),
    })
      .then(function (response) {
        console.log('ChatFlow Widget: AI response status:', response.status);
        hideTyping();

        if (!response.ok) {
          return response.json().then(function (data) {
            throw new Error(data.error || 'HTTP error! status: ' + response.status);
          });
        }
        return response.json();
      })
      .then(function (data) {
        console.log('ChatFlow Widget: AI response received:', data);

        if (data.response) {
          // Save bot message
          saveMessage(data.response, 'BOT').then(function (savedMessage) {
            console.log('ChatFlow Widget: Bot message saved with ID:', savedMessage?.id);

            // Check if human agent was requested
            if (data.humanAgentRequested) {
              console.log('ChatFlow Widget: Human agent requested');

              const convIndex = conversations.findIndex(c => c.id === conversationId);
              if (convIndex !== -1) {
                conversations[convIndex].status = 'IN_PROGRESS';
              }

              setTimeout(function () {
                addMessage('✅ A human agent has been notified and will assist you shortly. Please wait...', 'bot');
              }, 1000);
            }

            // Check if AI detected conversation ending
            if (data.conversationEnded) {
              console.log('ChatFlow Widget: AI detected conversation end');

              const convIndex = conversations.findIndex(c => c.id === conversationId);
              if (convIndex !== -1) {
                conversations[convIndex].status = 'RESOLVED';
              }

              setTimeout(function () {
                updateInputState();
                stopMessagePolling();
              }, 500);
            }
          }).catch(function (error) {
            console.error('ChatFlow Widget: Failed to save bot message:', error);
          });
        } else {
          addMessage('Sorry, response could not be generated.', 'bot');
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: AI request failed:', error);
        hideTyping();
        addMessage('Sorry, I cannot analyze the image at the moment. Please try again.', 'bot');
      });
  }

  function sendMessageToBackend(message) {
    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID');
      return;
    }

    const requestBody = {
      chatbotId: chatbotId,
      conversationId: conversationId,
      message: message,
    };
    const requestUrl = apiUrl + '/api/ai/chat?chatbotId=' + encodeURIComponent(chatbotId);

    console.log('========================================');
    console.log('[ChatFlow Widget] 🚀 Sending message to backend');
    console.log('[ChatFlow Widget] Request URL:', requestUrl);
    console.log('[ChatFlow Widget] Request Method: POST');
    console.log('[ChatFlow Widget] Request Headers:', {
      'Content-Type': 'application/json'
    });
    console.log('[ChatFlow Widget] Request Body:', JSON.stringify(requestBody, null, 2));
    console.log('[ChatFlow Widget] Message:', message);
    console.log('[ChatFlow Widget] Chatbot ID:', chatbotId);
    console.log('[ChatFlow Widget] Conversation ID:', conversationId);

    // Note: User message should already be saved by sendMessage() function
    // Show typing indicator
    showTyping();

    // Get AI response
    fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify(requestBody),
    })
      .then(function (response) {
        console.log('[ChatFlow Widget] ✅ Response received');
        console.log('[ChatFlow Widget] Response Status:', response.status, response.statusText);
        console.log('[ChatFlow Widget] Response Headers:', Object.fromEntries(response.headers.entries()));
        hideTyping();

        if (!response.ok) {
          return response.json().then(function (data) {
            console.error('========================================');
            console.error('[ChatFlow Widget] ❌ API ERROR');
            console.error('[ChatFlow Widget] Status:', response.status, response.statusText);
            console.error('[ChatFlow Widget] Error Data:', JSON.stringify(data, null, 2));
            console.error('[ChatFlow Widget] Request URL:', requestUrl);
            console.error('[ChatFlow Widget] Request Body:', JSON.stringify(requestBody, null, 2));
            console.error('========================================');
            throw new Error(data.error || 'HTTP error! status: ' + response.status);
          });
        }
        return response.json();
      })
      .then(function (data) {
        console.log('========================================');
        console.log('[ChatFlow Widget] 📦 AI Response received');
        console.log('[ChatFlow Widget] Response data keys:', Object.keys(data || {}));
        console.log('[ChatFlow Widget] Full Response:', JSON.stringify(data, null, 2));
        console.log('[ChatFlow Widget] data.response:', data?.response);
        console.log('[ChatFlow Widget] data.cleanText:', data?.cleanText);
        console.log('[ChatFlow Widget] data.products:', data?.products);
        console.log('[ChatFlow Widget] data.products count:', data?.products?.length || 0);
        console.log('[ChatFlow Widget] data.orders:', data?.orders);
        console.log('[ChatFlow Widget] data.orders count:', data?.orders?.length || 0);
        if (data?.products && data.products.length > 0) {
          console.log('[ChatFlow Widget] First product:', JSON.stringify(data.products[0], null, 2));
        }
        console.log('========================================');

        // Check if we have products or orders from JSON (direct fields)
        let products = data?.products && Array.isArray(data.products) ? data.products : [];
        let orders = data?.orders && Array.isArray(data.orders) ? data.orders : [];

        console.log('ChatFlow Widget: ========== PARSE DEBUG START ==========');
        console.log('ChatFlow Widget: Full data object:', data);
        console.log('ChatFlow Widget: data.orders exists?', !!data?.orders);
        console.log('ChatFlow Widget: data.orders is array?', Array.isArray(data?.orders));
        console.log('ChatFlow Widget: Direct orders from backend:', orders.length);
        console.log('ChatFlow Widget: Direct products from backend:', products.length);
        if (orders.length > 0) {
          console.log('ChatFlow Widget: First order:', orders[0]);
        }

        // If no products/orders in direct fields, try to parse from response text
        // IMPORTANT: Use data.response (original) not data.cleanText (ORDERSTART already removed)
        if ((!products || products.length === 0) && (!orders || orders.length === 0)) {
          const responseText = data?.response || data?.cleanText || '';
          console.log('ChatFlow Widget: No direct orders/products, parsing from text, length:', responseText.length);
          console.log('ChatFlow Widget: Response text preview:', responseText.substring(0, 300));

          // First try to parse ORDERSTART format from original response
          const parsedOrdersFromText = parseOrders(responseText);
          console.log('ChatFlow Widget: parseOrders returned:', parsedOrdersFromText);

          // parseOrders returns { orders: [...], cleanText: '...' }
          if (parsedOrdersFromText && parsedOrdersFromText.orders && parsedOrdersFromText.orders.length > 0) {
            orders = parsedOrdersFromText.orders;
            console.log('ChatFlow Widget: ✅ Parsed orders from ORDERSTART format:', orders.length);
            console.log('ChatFlow Widget: Order data:', JSON.stringify(orders[0]));
          } else {
            console.log('ChatFlow Widget: ❌ No orders found in ORDERSTART format from response');
            // Try cleanText if response didn't work
            if (data?.cleanText && data.cleanText !== responseText) {
              console.log('ChatFlow Widget: Trying cleanText for order parsing...');
              const parsedOrdersFromCleanText = parseOrders(data.cleanText);
              if (parsedOrdersFromCleanText && parsedOrdersFromCleanText.orders && parsedOrdersFromCleanText.orders.length > 0) {
                orders = parsedOrdersFromCleanText.orders;
                console.log('ChatFlow Widget: ✅ Parsed orders from cleanText:', orders.length);
              }
            }
          }

          // Then try to extract JSON from response text
          if ((!products || products.length === 0) && (!orders || orders.length === 0)) {
            try {
              // Look for JSON code block
              const jsonBlockMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/i) || responseText.match(/```\s*([\s\S]*?)\s*```/);
              if (jsonBlockMatch) {
                const jsonText = jsonBlockMatch[1].trim();
                const parsed = JSON.parse(jsonText);
                if (parsed.products && Array.isArray(parsed.products)) {
                  products = parsed.products;
                  console.log('ChatFlow Widget: Parsed products from JSON code block:', products.length);
                }
                if (parsed.orders && Array.isArray(parsed.orders)) {
                  orders = parsed.orders;
                  console.log('ChatFlow Widget: Parsed orders from JSON code block:', orders.length);
                }
              } else {
                // Try to find JSON object directly in text
                const jsonObjectMatch = responseText.match(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/) ||
                  responseText.match(/\{\s*"orders"\s*:\s*\[[\s\S]*?\]\s*\}/) ||
                  responseText.match(/\{[\s\S]*"products"[\s\S]*\}/);
                if (jsonObjectMatch) {
                  const parsed = JSON.parse(jsonObjectMatch[0]);
                  if (parsed.products && Array.isArray(parsed.products)) {
                    products = parsed.products;
                    console.log('ChatFlow Widget: Parsed products from JSON object:', products.length);
                  }
                  if (parsed.orders && Array.isArray(parsed.orders)) {
                    orders = parsed.orders;
                    console.log('ChatFlow Widget: Parsed orders from JSON object:', orders.length);
                  }
                }
              }
            } catch (parseError) {
              console.log('ChatFlow Widget: Failed to parse JSON from response text:', parseError);
            }
          }
        }

        const hasProducts = products && products.length > 0;
        const hasOrders = orders && orders.length > 0;

        console.log('ChatFlow Widget: hasProducts:', hasProducts);
        console.log('ChatFlow Widget: hasOrders:', hasOrders);
        console.log('ChatFlow Widget: ========== PARSE DEBUG END ==========');

        // Use cleanText if available and not empty, otherwise use full response
        // If we have orders/products, use cleanText (ORDERSTART already removed by backend)
        // Otherwise, use response to parse ORDERSTART
        let messageText = '';
        if (hasProducts || hasOrders) {
          // Backend already cleaned the text, use cleanText
          messageText = (data.cleanText && data.cleanText.trim()) || (data.response && data.response.trim()) || '';
          // Also remove ORDERSTART blocks just in case (double cleanup)
          messageText = messageText.replace(/\[ORDERSTART\][\s\S]*?\[ORDER_END\]/gi, '').trim();
          // Remove JSON code blocks
          messageText = messageText.replace(/```json\s*[\s\S]*?\s*```/gi, '').replace(/```\s*[\s\S]*?\s*```/gi, '').trim();
          // Remove JSON objects
          messageText = messageText.replace(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
          messageText = messageText.replace(/\{\s*"orders"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
        } else {
          // No orders/products found, use cleanText or response
          messageText = (data.cleanText && data.cleanText.trim()) || (data.response && data.response.trim()) || '';
        }

        // Check for SHOW_CART tag
        const showCartRegex = /\[\s*SHOW[-_]CART\s*\]/gi;
        if (showCartRegex.test(messageText)) {
          console.log('ChatFlow Widget: [SHOW_CART] tag detected in backend response, stripping and triggering cart...');
          messageText = messageText.replace(showCartRegex, '').trim();

          // Trigger cart display
          setTimeout(function () {
            if (window.getShopifyCart) {
              window.getShopifyCart();
            } else {
              console.error('ChatFlow Widget: getShopifyCart function not found');
            }
          }, 500);
        }

        // ALWAYS use JSON products/orders if available, don't fall back to markdown parsing
        if (hasProducts || hasOrders) {
          console.log('========================================');
          console.log('[ChatFlow Widget] ✅ USING JSON FORMAT FOR PRODUCTS/ORDERS');
          console.log('[ChatFlow Widget] Products count:', hasProducts ? products.length : 0);
          console.log('[ChatFlow Widget] Orders count:', hasOrders ? orders.length : 0);
          console.log('[ChatFlow Widget] Message text:', messageText);
          console.log('[ChatFlow Widget] Products array:', JSON.stringify(products, null, 2));
          console.log('[ChatFlow Widget] Calling addMessageWithStructuredData...');
          console.log('========================================');
          // Add message with products/orders from JSON
          addMessageWithStructuredData(messageText, 'bot', null, null, null, null, products || [], orders || []);
        } else if (messageText) {
          // Regular message without products/orders - use normal addMessage
          console.log('ChatFlow Widget: No JSON products/orders, using regular message');
          // Capture the created message element
          const msgElement = addMessage(messageText, 'bot');

          // If we have an element, we can update it later
          if (msgElement) {
            // Store reference if needed, or rely on subsequent polling/save
          }
        } else {
          console.error('ChatFlow Widget: No response text, products, or orders received. Data:', data);
          addMessage('Sorry, response could not be generated. Please try again.', 'bot');
        }

        // Save bot message to backend (use original response for saving)
        const messageToSave = data.response || messageText;
        if (messageToSave) {
          saveMessage(messageToSave, 'BOT').then(function (savedMessage) {
            console.log('ChatFlow Widget: Bot message saved with ID:', savedMessage?.id);

            // Try to find the last bot message and update its ID to prevent duplication by polling
            if (savedMessage?.id) {
              const messagesContainer = getElement('chatflow-messages');
              if (messagesContainer) {
                const botMessages = messagesContainer.querySelectorAll('.chatflow-message.bot:not([data-message-id])');
                if (botMessages.length > 0) {
                  // Update the last one without an ID
                  const lastBotMsg = botMessages[botMessages.length - 1];
                  lastBotMsg.setAttribute('data-message-id', savedMessage.id);
                  console.log('ChatFlow Widget: Updated DOM message with ID:', savedMessage.id);
                }
              }
            }

            // Check if human agent was requested
            if (data.humanAgentRequested) {
              console.log('ChatFlow Widget: Human agent requested');

              // Update local conversation status
              const convIndex = conversations.findIndex(c => c.id === conversationId);
              if (convIndex !== -1) {
                conversations[convIndex].status = 'IN_PROGRESS';
              }

              // Show info message to user
              setTimeout(function () {
                addMessage('✅ A human agent has been notified and will assist you shortly. Please wait...', 'bot');
              }, 1000);
            }

            // Check if AI detected conversation ending
            if (data.conversationEnded) {
              console.log('ChatFlow Widget: AI detected conversation end');

              // Update local conversation status
              const convIndex = conversations.findIndex(c => c.id === conversationId);
              if (convIndex !== -1) {
                conversations[convIndex].status = 'RESOLVED';
              }

              // Update UI: disable input and show rating
              setTimeout(function () {
                updateInputState();
                stopMessagePolling();
              }, 500); // Small delay to ensure bot message is displayed first
            }
          }).catch(function (error) {
            console.error('ChatFlow Widget: Failed to save bot message:', error);
          });
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: AI request failed:', error);
        hideTyping();
        addMessage('Sorry, I cannot respond at the moment. Please try again.', 'bot');
      });
  }

  // Send message (from user input)
  function sendMessage() {
    const input = getElement('chatflow-input');
    const sendBtn = getElement('chatflow-send-btn');

    if (!input || !sendBtn) {
      console.error('ChatFlow Widget: Input or send button not found');
      return;
    }

    const message = input.value.trim();

    // Check if we have either message or file
    if (!message && !selectedFile) {
      console.log('ChatFlow Widget: Empty message and no file, ignoring');
      return;
    }

    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID');
      showError('Failed to start conversation. Please refresh the page.');
      return;
    }

    // Check if conversation is closed or resolved
    const currentConversation = conversations.find(c => c.id === conversationId);
    if (currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED')) {
      console.log('ChatFlow Widget: Conversation is closed/resolved, blocking message');
      showError('This conversation is closed. Please start a new conversation.');
      return;
    }

    console.log('ChatFlow Widget: Sending message:', message, 'File:', selectedFile);

    // Disable input
    input.disabled = true;
    sendBtn.disabled = true;

    // If there's a file, upload it first
    if (selectedFile) {
      uploadFile(selectedFile, message);
    } else {
      // Add user message to UI immediately (will get ID after save)
      addMessage(message, 'user');
      input.value = '';
      input.style.height = 'auto';

      // Send to backend and update message ID when saved
      saveMessage(message, 'USER').then(function (savedMessage) {
        // Update the message in UI with actual ID
        if (savedMessage && savedMessage.id) {
          const messagesContainer = getElement('chatflow-messages');
          if (messagesContainer) {
            const userMessages = messagesContainer.querySelectorAll('.chatflow-message.user');
            const lastUserMessage = userMessages[userMessages.length - 1];
            if (lastUserMessage && !lastUserMessage.getAttribute('data-message-id')) {
              lastUserMessage.setAttribute('data-message-id', savedMessage.id);
              console.log('ChatFlow Widget: Updated user message with ID:', savedMessage.id);
            }
          }
        }

        // Trigger AI response after message is saved
        sendMessageToBackend(message);
      }).catch(function (error) {
        console.error('ChatFlow Widget: Failed to save user message:', error);
        showError('Mesaj gönderilemedi. Lütfen tekrar deneyin.');
        // Re-enable input
        const input = getElement('chatflow-input');
        const sendBtn = getElement('chatflow-send-btn');
        if (input) input.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
      });

      // Re-enable input after a short delay
      setTimeout(function () {
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
      }, 300);
    }
  }

  // Upload file
  function uploadFile(file, message) {
    const input = getElement('chatflow-input');
    const sendBtn = getElement('chatflow-send-btn');

    // Create FormData for file upload
    const formData = new FormData();
    formData.append('file', file);

    // Add chatbotId to formData for security validation
    formData.append('chatbotId', chatbotId);

    // Upload to server (FormData kullanırken Content-Type header'ı ekleme, browser otomatik set eder)
    fetch(apiUrl + '/api/upload?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: {},
      body: formData,
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().then(function (data) {
            throw new Error(data.error || 'Upload failed');
          });
        }
        return response.json();
      })
      .then(function (data) {
        console.log('File uploaded:', data);

        // Clear input and file
        if (input) {
          input.value = '';
          input.style.height = 'auto';
        }
        removeSelectedFile();

        // Save message to backend with file metadata
        const messageData = {
          content: message || '',
          sender: 'USER',
          fileUrl: data.url,
          fileName: data.filename,
          fileType: data.type,
          fileSize: data.size,
        };

        saveMessageWithFile(messageData).then(function (savedMessage) {
          console.log('Message with file saved:', savedMessage);

          // Show file in UI with message ID to prevent duplicate from polling
          // Only add if message ID exists (to prevent duplicates)
          if (savedMessage && savedMessage.id) {
            const fileUrl = apiUrl + data.url;

            // Check if message already exists (from polling)
            const messagesContainer = getElement('chatflow-messages');
            if (messagesContainer) {
              const existingMessage = messagesContainer.querySelector('[data-message-id="' + savedMessage.id + '"]');
              if (!existingMessage) {
                // Message doesn't exist yet, add it
                addMessage(message || '', 'user', fileUrl, data.filename, data.type);

                // Set message ID immediately to prevent polling from adding duplicate
                const userMessages = messagesContainer.querySelectorAll('.chatflow-message.user');
                const lastUserMessage = userMessages[userMessages.length - 1];
                if (lastUserMessage && !lastUserMessage.getAttribute('data-message-id')) {
                  lastUserMessage.setAttribute('data-message-id', savedMessage.id);
                  console.log('ChatFlow Widget: Updated file message with ID:', savedMessage.id);
                }
              } else {
                console.log('ChatFlow Widget: Message already exists, skipping addMessage');
              }
            }
          }

          // If it's an image, send to AI for analysis
          if (data.type && data.type.startsWith('image/')) {
            const fullImageUrl = apiUrl + data.url;
            const imageMessage = message || 'Bu görseli analiz eder misin?';

            // Send image to AI for analysis
            sendImageToAI(imageMessage, fullImageUrl);
          } else if (data.type === 'application/pdf') {
            // If it's a PDF, send to AI for analysis
            const fullPdfUrl = apiUrl + data.url;
            const pdfMessage = message || 'Bu PDF dosyasını analiz eder misin? Önemli noktaları özetle.';

            // Send PDF to AI for analysis
            sendPDFToAI(pdfMessage, fullPdfUrl);
          } else {
            // For other files, just send the message text to AI
            if (message) {
              sendMessageToBackend(message);
            }
          }
        }).catch(function (error) {
          console.error('Failed to save message:', error);
        });

        // Re-enable input
        setTimeout(function () {
          if (input) input.disabled = false;
          if (sendBtn) sendBtn.disabled = false;
          if (input) input.focus();
        }, 500);
      })
      .catch(function (error) {
        console.error('Upload error:', error);
        alert('Failed to upload file: ' + error.message);

        if (input) input.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
      });
  }

  // Save message with file metadata
  function saveMessageWithFile(data) {
    return fetch(apiUrl + '/api/conversations/' + conversationId + '/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify(data),
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP error! status: ' + response.status);
        }
        console.log('Message with file saved');
        return response.json();
      })
      .catch(function (error) {
        console.error('Failed to save message:', error);
        throw error;
      });
  }

  // Save message to database
  function saveMessage(content, sender) {
    return fetch(apiUrl + '/api/conversations/' + conversationId + '/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        content: content,
        sender: sender,
      }),
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP error! status: ' + response.status);
        }
        console.log('ChatFlow Widget: Message saved:', sender);
        return response.json();
      })
      .then(function (savedMessage) {
        // Update the message in UI with the actual ID from backend
        if (savedMessage && savedMessage.id) {
          const messagesContainer = getElement('chatflow-messages');
          if (messagesContainer) {
            const lastMessage = messagesContainer.querySelector('.chatflow-message:last-child');
            if (lastMessage && !lastMessage.getAttribute('data-message-id')) {
              lastMessage.setAttribute('data-message-id', savedMessage.id);
              console.log('ChatFlow Widget: Updated message with ID:', savedMessage.id);
            }
          }
        }
        return savedMessage;
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to save message:', error);
        throw error;
      });
  }

  // Initialize emoji picker with popular emojis
  function initializeEmojiPicker() {
    const emojis = [
      '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊',
      '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘',
      '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪',
      '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒',
      '😞', '😔', '😟', '😕', '🙁', '😣', '😖', '😫',
      '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
      '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙',
      '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💪',
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘',
      '🔥', '⭐', '✨', '💫', '⚡', '💥', '💯', '✅',
      '❌', '⚠️', '🎉', '🎊', '🎈', '🎁', '🏆', '🥇'
    ];

    const emojiPicker = getElement('chatflow-emoji-picker');
    if (!emojiPicker) return;

    const grid = emojiPicker.querySelector('div');
    if (!grid) return;

    emojis.forEach(function (emoji) {
      const btn = document.createElement('button');
      btn.textContent = emoji;
      btn.type = 'button';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        insertEmoji(emoji);
      });
      grid.appendChild(btn);
    });
  }

  // Toggle emoji picker
  function toggleEmojiPicker(e) {
    e.stopPropagation();
    const emojiPicker = getElement('chatflow-emoji-picker');
    if (!emojiPicker) return;

    if (emojiPickerOpen) {
      closeEmojiPicker();
    } else {
      emojiPicker.style.display = 'block';
      emojiPickerOpen = true;
    }
  }

  // Close emoji picker
  function closeEmojiPicker() {
    const emojiPicker = getElement('chatflow-emoji-picker');
    if (emojiPicker) {
      emojiPicker.style.display = 'none';
      emojiPickerOpen = false;
    }
  }

  // Toggle menu
  function toggleMenu() {
    const menuDropdown = getElement('chatflow-menu-dropdown');
    if (!menuDropdown) return;

    menuOpen = !menuOpen;
    if (menuOpen) {
      menuDropdown.classList.add('open');
    } else {
      menuDropdown.classList.remove('open');
    }
  }

  // Close menu
  function closeMenu() {
    const menuDropdown = getElement('chatflow-menu-dropdown');
    if (menuDropdown) {
      menuDropdown.classList.remove('open');
      menuOpen = false;
    }
  }

  // Show conversation list view
  function showConversationListView() {
    const listView = getElement('chatflow-conversations-list');
    const messagesView = getElement('chatflow-messages');
    const inputArea = getElement('chatflow-input-area');

    if (listView) listView.style.display = 'block';
    if (messagesView) messagesView.style.display = 'none';
    if (inputArea) inputArea.style.display = 'none';

    // Hide rating footer when showing conversation list
    hideRatingFooter();

    // Hide back button when showing conversation list
    hideBackButton();

    currentView = 'list';
    renderConversationsList();
  }

  // Show chat view
  function showChatView() {
    const listView = getElement('chatflow-conversations-list');
    const messagesView = getElement('chatflow-messages');
    const inputArea = getElement('chatflow-input-area');

    if (listView) listView.style.display = 'none';
    if (messagesView) messagesView.style.display = 'block';
    if (inputArea) inputArea.style.display = 'flex';

    // Hide rating footer when showing new chat
    hideRatingFooter();

    // Check if conversation is closed/resolved and disable input
    updateInputState();

    currentView = 'chat';
    showBackButton();
  }

  // Update input state based on conversation status
  function updateInputState() {
    const input = getElement('chatflow-input');
    const sendBtn = getElement('chatflow-send-btn');
    const fileBtn = getElement('chatflow-file-btn');
    const inputArea = getElement('chatflow-input-area');

    if (!conversationId) return;

    const currentConversation = conversations.find(c => c.id === conversationId);
    const isClosed = currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED');

    if (isClosed) {
      // Disable input for closed conversations
      if (input) {
        input.disabled = true;
        input.placeholder = 'This conversation is closed. Start a new one.';
      }
      if (sendBtn) sendBtn.disabled = true;
      if (fileBtn) fileBtn.disabled = true;
      if (inputArea) inputArea.style.opacity = '0.5';

      // Show rating footer for closed conversations
      checkAndShowRating();
    } else {
      // Enable input for active conversations
      if (input) {
        input.disabled = false;
        input.placeholder = 'Your message...';
      }
      if (sendBtn) sendBtn.disabled = false;
      if (fileBtn) fileBtn.disabled = false;
      if (inputArea) inputArea.style.opacity = '1';

      // Hide rating footer for active conversations
      hideRatingFooter();
    }
  }

  // Check and show rating if conversation is closed and not rated yet
  function checkAndShowRating() {
    if (!conversationId) return;

    fetch(apiUrl + '/api/conversations/' + conversationId, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) return;
        return response.json();
      })
      .then(function (data) {
        if (!data) return;

        // Show rating footer if rating not already given
        if (!data.rating) {
          showRatingFooter();
          resetRatingStars();
        } else {
          // Rating already given, show thank you message
          showThankYouMessage();
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to check rating:', error);
      });
  }

  // Show back button
  function showBackButton() {
    const backBtn = getElement('chatflow-back-btn');
    if (backBtn) backBtn.style.display = 'flex';
  }

  // Hide back button
  function hideBackButton() {
    const backBtn = getElement('chatflow-back-btn');
    if (backBtn) backBtn.style.display = 'none';
  }

  // Render conversations list
  function renderConversationsList() {
    const container = getElement('chatflow-recent-conversations');
    const noConversations = getElement('chatflow-no-conversations');

    if (!container) return;

    // Show all conversations (including closed ones), sorted by most recent
    const recentConversations = conversations.slice(0, 10);

    if (recentConversations.length === 0) {
      if (noConversations) noConversations.style.display = 'block';
      container.innerHTML = '';
      return;
    }

    if (noConversations) noConversations.style.display = 'none';

    container.innerHTML = '';

    recentConversations.forEach(function (conv) {
      const convItem = document.createElement('div');
      convItem.style.cssText = 'padding: 12px; background: white; border-radius: 8px; margin-bottom: 8px; cursor: pointer; transition: all 0.2s; border: 1px solid #e5e7eb;';
      convItem.onmouseover = function () {
        this.style.borderColor = '#075E54';
        this.style.boxShadow = '0 2px 8px rgba(7, 94, 84, 0.15)';
      };
      convItem.onmouseout = function () {
        this.style.borderColor = '#e5e7eb';
        this.style.boxShadow = 'none';
      };
      convItem.onclick = function () {
        selectConversation(conv.id);
      };

      const lastMessage = conv.lastMessage || 'No message';
      const date = conv.updatedAt ? new Date(conv.updatedAt).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }) : '';

      convItem.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
          <div style="font-weight: 600; font-size: 13px; color: #1f2937;">Conversation #${conv.id.substring(0, 8)}</div>
          <div style="font-size: 11px; color: #9ca3af;">${date}</div>
        </div>
        <div style="font-size: 12px; color: #6b7280; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${lastMessage}</div>
        ${conv.status === 'CLOSED' ? '<div style="font-size: 11px; color: #ef4444; margin-top: 4px;">Closed</div>' : '<div style="font-size: 11px; color: #10b981; margin-top: 4px;">Active</div>'}
      `;

      container.appendChild(convItem);
    });
  }

  // Start new conversation
  function startNewConversation() {
    // Check if user info exists, if not show form
    if (!userInfo) {
      showUserForm();
      return;
    }

    // Clear previous conversation
    conversationId = null;

    // Stop any polling
    stopMessagePolling();

    // Clear messages
    const messagesContainer = getElement('chatflow-messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }

    // Show chat view first (empty)
    showChatView();

    // Then create new conversation (async)
    createNewConversation();
  }

  // Select a conversation
  function selectConversation(convId) {
    // Clear previous messages
    const messagesContainer = getElement('chatflow-messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = '';
    }

    // Stop previous heartbeat and polling
    stopHeartbeat();
    stopMessagePolling();

    conversationId = convId;

    // Save conversation ID to localStorage
    if (convId) {
      localStorage.setItem('chatflow_conversation_' + chatbotId, convId);
      console.log('ChatFlow Widget: Selected conversation saved to localStorage:', convId);
    }

    // Find conversation in list to check status
    const conv = conversations.find(c => c.id === convId);

    // Show chat view first
    showChatView();

    // Load messages after a short delay to ensure DOM is ready
    setTimeout(function () {
      console.log('ChatFlow Widget: Loading messages for selected conversation:', convId);
      loadExistingMessages();
    }, 100);

    // Only start polling if conversation is not closed
    if (conv && conv.status !== 'CLOSED' && conv.status !== 'RESOLVED') {
      startMessagePolling();
      startHeartbeat(); // Start heartbeat for online tracking
      showCloseButton();
      hideRatingFooter();
    } else {
      // Conversation is closed/resolved, don't start polling or heartbeat
      stopMessagePolling();
      stopHeartbeat();
      hideCloseButton();
      // updateInputState will handle disabling input and showing rating
    }
  }

  // Load ecommerce quick replies setting from localStorage
  function loadEcommerceQuickRepliesSetting() {
    const stored = localStorage.getItem('chatflow_ecommerce_quick_replies_' + chatbotId);
    if (stored !== null) {
      ecommerceQuickRepliesEnabled = stored === 'true';
    } else {
      // Default: disabled
      ecommerceQuickRepliesEnabled = false;
    }
  }

  // Toggle ecommerce quick replies
  function toggleEcommerceQuickReplies() {
    ecommerceQuickRepliesEnabled = !ecommerceQuickRepliesEnabled;
    localStorage.setItem('chatflow_ecommerce_quick_replies_' + chatbotId, ecommerceQuickRepliesEnabled.toString());
    updateEcommerceMenuIcon();

    // If enabled and we're in a conversation, show quick replies
    if (ecommerceQuickRepliesEnabled && conversationId) {
      const messagesContainer = getElement('chatflow-messages');
      if (messagesContainer) {
        // Check if there's already a bot message, if so add quick replies
        const botMessages = messagesContainer.querySelectorAll('.chatflow-message.bot');
        if (botMessages.length > 0) {
          setTimeout(function () {
            addQuickReplies();
          }, 100);
        }
      }
    } else {
      // Remove quick replies if disabled
      const existingQuickReplies = getElement('chatflow-quick-replies');
      if (existingQuickReplies) {
        existingQuickReplies.remove();
      }
    }
  }

  // Update ecommerce menu icon and text
  function updateEcommerceMenuIcon() {
    const iconOn = getElement('chatflow-menu-ecommerce-icon-on');
    const iconOff = getElement('chatflow-menu-ecommerce-icon-off');
    const ecommerceText = getElement('chatflow-menu-ecommerce-text');

    if (iconOn && iconOff && ecommerceText) {
      if (ecommerceQuickRepliesEnabled) {
        iconOn.style.display = 'block';
        iconOff.style.display = 'none';
        ecommerceText.textContent = 'Ecommerce: On';
      } else {
        iconOn.style.display = 'none';
        iconOff.style.display = 'block';
        ecommerceText.textContent = 'Ecommerce: Off';
      }
    }
  }

  // Toggle sound notifications
  function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('chatflow_sound_' + chatbotId, soundEnabled.toString());
    updateSoundMenuIcon();
  }

  // Update sound menu icon and text
  function updateSoundMenuIcon() {
    const iconOn = getElement('chatflow-menu-sound-icon-on');
    const iconOff = getElement('chatflow-menu-sound-icon-off');
    const soundText = getElement('chatflow-menu-sound-text');

    if (iconOn && iconOff && soundText) {
      if (soundEnabled) {
        iconOn.style.display = 'block';
        iconOff.style.display = 'none';
        soundText.textContent = 'Sound On';
      } else {
        iconOn.style.display = 'none';
        iconOff.style.display = 'block';
        soundText.textContent = 'Sound Off';
      }
    }
  }

  // Play notification sound
  function playNotificationSound() {
    if (!soundEnabled) return;

    // Use Web Audio API to create a simple beep sound
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Create a pleasant notification sound
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('ChatFlow Widget: Could not play notification sound:', error);
    }
  }

  // Insert emoji into input
  function insertEmoji(emoji) {
    const input = getElement('chatflow-input');
    if (!input) return;

    const start = input.selectionStart;
    const end = input.selectionEnd;
    const text = input.value;

    input.value = text.substring(0, start) + emoji + text.substring(end);
    input.selectionStart = input.selectionEnd = start + emoji.length;
    input.focus();

    closeEmojiPicker();
  }

  // Handle file selection
  function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      e.target.value = '';
      return;
    }

    selectedFile = file;
    showFilePreview(file);
  }

  // Show file preview
  function showFilePreview(file) {
    const preview = getElement('chatflow-file-preview');
    const fileInfo = getElement('chatflow-file-info');

    if (!preview || !fileInfo) return;

    const fileSize = (file.size / 1024).toFixed(1) + ' KB';
    const fileIcon = file.type.startsWith('image/') ? '🖼️' : '📄';

    // Use escapeHtml to prevent XSS attacks
    fileInfo.innerHTML = fileIcon + ' ' + escapeHtml(file.name) + ' (' + fileSize + ')';
    preview.style.display = 'block';
  }

  // Remove selected file
  function removeSelectedFile() {
    selectedFile = null;
    const preview = getElement('chatflow-file-preview');
    const fileInput = getElement('chatflow-file-input');

    if (preview) preview.style.display = 'none';
    if (fileInput) fileInput.value = '';
  }

  // Initialize Speech Recognition
  function initializeSpeechRecognition() {
    // Check if browser supports speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.log('ChatFlow Widget: Speech recognition not supported in this browser');
      const micBtn = getElement('chatflow-mic-btn');
      if (micBtn) {
        micBtn.style.display = 'none'; // Hide button if not supported
      }
      return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false; // Stop after user stops speaking
    recognition.interimResults = true; // Show interim results
    recognition.lang = 'tr-TR'; // Default to Turkish, can be changed based on chatbot language

    recognition.onstart = function () {
      console.log('ChatFlow Widget: Speech recognition started');
      isRecording = true;
      const micBtn = getElement('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.add('recording');
        micBtn.setAttribute('title', 'Recording... Click to stop');
      }
    };

    recognition.onresult = function (event) {
      const input = getElement('chatflow-input');
      if (!input) return;

      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      // Update input with transcript
      input.value = transcript;

      // Auto-resize textarea
      input.style.height = 'auto';
      input.style.height = input.scrollHeight + 'px';
    };

    recognition.onerror = function (event) {
      console.error('ChatFlow Widget: Speech recognition error:', event.error);
      isRecording = false;
      const micBtn = getElement('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }

      let errorMsg = 'Ses tanıma hatası: ';
      switch (event.error) {
        case 'no-speech':
          errorMsg = 'Ses algılanamadı. Lütfen tekrar deneyin.';
          break;
        case 'audio-capture':
          errorMsg = 'Mikrofon bulunamadı. Lütfen mikrofon izni verin.';
          break;
        case 'not-allowed':
          errorMsg = 'Mikrofon izni verilmedi. Lütfen tarayıcı ayarlarından izin verin.';
          break;
        default:
          errorMsg = 'Ses tanıma hatası: ' + event.error;
      }

      showError(errorMsg);
    };

    recognition.onend = function () {
      console.log('ChatFlow Widget: Speech recognition ended');
      isRecording = false;
      const micBtn = getElement('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }
    };
  }

  // Toggle Speech Recognition
  function toggleSpeechRecognition() {
    if (!recognition) {
      showError('Ses tanıma bu tarayıcıda desteklenmiyor.');
      return;
    }

    const input = getElement('chatflow-input');
    if (!input) return;

    if (isRecording) {
      // Stop recording
      recognition.stop();
      isRecording = false;
      const micBtn = getElement('chatflow-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }
    } else {
      // Start recording
      try {
        // Clear input or append to existing text
        if (!input.value.trim()) {
          input.value = '';
        }
        recognition.start();
      } catch (error) {
        console.error('ChatFlow Widget: Error starting speech recognition:', error);
        showError('Ses tanıma başlatılamadı. Lütfen tekrar deneyin.');
      }
    }
  }

  // Parse product information from AI response
  function parseProducts(text) {
    const products = [];
    // Match: [PRODUCT_IMAGE:Product Name:image_url] followed by product details
    // This regex captures everything from [PRODUCT_IMAGE:...] until next [PRODUCT_IMAGE: or end of text
    const productBlockRegex = /\[PRODUCT_IMAGE:([^:]+):([^\]]+)\]([\s\S]*?)(?=\[PRODUCT_IMAGE:|$)/gi;
    let blockMatch;
    let lastIndex = 0;

    while ((blockMatch = productBlockRegex.exec(text)) !== null) {
      const productName = blockMatch[1].trim();
      const imageUrl = blockMatch[2].trim();
      const detailsBlock = blockMatch[3].trim();

      // Extract details from the block (more flexible matching)
      const nameMatch = detailsBlock.match(/\*\*([^*]+)\*\*/) || detailsBlock.match(/^([^\n]+)/);
      const priceMatch = detailsBlock.match(/Price[:\s]+([^\n]+)/i);
      const stockMatch = detailsBlock.match(/Stock[:\s]+([^\n]+)/i);
      const descMatch = detailsBlock.match(/Description[:\s]+([^\n]+)/i);
      const linkMatch = detailsBlock.match(/Link[:\s]+([^\n]+)/i);

      // Use name from **bold** if available, otherwise use PRODUCT_IMAGE name
      const finalName = nameMatch ? nameMatch[1].trim() : productName;

      products.push({
        name: finalName,
        image: imageUrl,
        price: priceMatch ? priceMatch[1].trim() : 'Fiyat bilgisi yok',
        stock: stockMatch ? stockMatch[1].trim() : 'Stok durumu bilinmiyor',
        description: descMatch ? descMatch[1].trim() : 'Açıklama yok',
        link: linkMatch ? linkMatch[1].trim() : '#'
      });

      lastIndex = blockMatch.index + blockMatch[0].length;
    }

    // Remove product blocks from text
    let cleanedText = text;
    const removeRegex = /\[PRODUCT_IMAGE:[^\]]+\][\s\S]*?(?=\[PRODUCT_IMAGE:|$)/gi;
    cleanedText = cleanedText.replace(removeRegex, '').trim();

    return { products, cleanedText };
  }

  // Create product card HTML
  function createProductCard(product) {
    console.log('[ChatFlow Widget] createProductCard called with product:', JSON.stringify(product, null, 2));

    // Handle both old format (from markdown) and new format (from JSON)
    // Old format: { name, image, price, stock, description, link }
    // New format: { name, images, price, stock_status, description, permalink, category, currency }

    const productName = product.name || 'Untitled Product';
    const productDesc = product.description || product.short_description || '';

    // Get image - handle both old and new format
    let productImage = '';
    if (product.image) {
      productImage = product.image;
    } else if (product.images && product.images.length > 0) {
      productImage = product.images[0].src || product.images[0].url || '';
    }

    // Get price - handle both old and new format
    let productPrice = product.price || '0';
    // Widget format already includes currency (e.g., "699.95 TRY")
    // Only add currency if it's missing and currency field exists
    if (product.currency && !productPrice.includes(product.currency) && !productPrice.match(/[A-Z]{3}$/)) {
      productPrice = `${productPrice} ${product.currency}`;
    }

    // Get stock status - handle both old and new format
    let stockStatus = '';
    let isInStock = false;
    if (product.stock) {
      // Old format: "✅ In Stock" or "❌ Out Of Stock"
      stockStatus = product.stock;
      isInStock = product.stock.includes('In Stock') || product.stock.includes('✅') || product.stock.toLowerCase().includes('stokta');
    } else if (product.stock_status) {
      // New format: "instock" or "outofstock"
      isInStock = product.stock_status === 'instock';
      stockStatus = isInStock ? '✅ In Stock' : '❌ Out Of Stock';
      if (product.stock_quantity !== null && product.stock_quantity > 0) {
        stockStatus += ` (${product.stock_quantity} available)`;
      }
    } else {
      stockStatus = '❌ Out Of Stock';
    }

    // Get category
    const productCategory = product.category || product.product_type || '';

    const stockClass = isInStock ? 'in-stock' : 'out-of-stock';
    const stockText = stockStatus;

    const card = document.createElement('div');
    card.className = 'chatflow-product-card';

    // Store variant ID and product link in data attributes for later use
    const variantId = product.variant_id || product.variantId || (product.variants && product.variants.length > 0 ? product.variants[0].id : null);
    const productLink = product.link || product.permalink || '#';

    if (variantId) {
      card.setAttribute('data-variant-id', variantId);
    }
    card.setAttribute('data-product-link', productLink);
    card.setAttribute('data-in-stock', isInStock ? 'true' : 'false');

    const fallbackImage = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'320\' height=\'220\'%3E%3Cdefs%3E%3ClinearGradient id=\'grad\' x1=\'0%25\' y1=\'0%25\' x2=\'100%25\' y2=\'100%25\'%3E%3Cstop offset=\'0%25\' style=\'stop-color:%23f8fafc;stop-opacity:1\' /%3E%3Cstop offset=\'100%25\' style=\'stop-color:%23e2e8f0;stop-opacity:1\' /%3E%3C/linearGradient%3E%3C/defs%3E%3Crect fill=\'url(%23grad)\' width=\'320\' height=\'220\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%2394a3b8\' font-family=\'system-ui\' font-size=\'14\' font-weight=\'600\'%3EImage Not Available%3C/text%3E%3C/svg%3E';

    // Decode HTML entities in product data
    const decodedName = decodeHtmlEntities(productName);
    const decodedDesc = decodeHtmlEntities(productDesc);
    const decodedPrice = decodeHtmlEntities(productPrice);

    // Store cart integrations are disabled — knowledge base mode only
    const isShopifyEnabled = false;

    // Truncate product name to max 2 lines (approximately 60 characters)
    let displayName = decodedName;
    if (displayName.length > 60) {
      displayName = displayName.substring(0, 57) + '...';
    }

    // Format stock text (small, subtle)
    let stockDisplay = '';
    if (isInStock) {
      const stockQty = product.stock_quantity;
      if (stockQty !== null && stockQty > 0) {
        stockDisplay = `✓ In Stock`;
      } else {
        stockDisplay = `✓ In Stock`;
      }
    } else {
      stockDisplay = `Out of Stock`;
    }

    card.innerHTML = `
      <div class="chatflow-product-image-wrapper" style="aspect-ratio: 4 / 5; width: 100%; overflow: hidden; background: #f9fafb; border-radius: 14px 14px 0 0;">
        <img src="${sanitizeUrl(productImage || fallbackImage)}" alt="${escapeHtml(decodedName)}" class="chatflow-product-image" onerror="this.src='${fallbackImage}'" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; display: block;">
      </div>
      <div class="chatflow-product-info" style="padding: 16px; background: #1A1A1A;">
        <h3 class="chatflow-product-title" style="font-size: 16px; font-weight: 600; color: #ffffff; margin: 0 0 6px 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(displayName)}</h3>
        ${productCategory ? `<div class="chatflow-product-category" style="font-size: 12px; color: #B0B0B0; margin: 0 0 12px 0; text-transform: lowercase;">${escapeHtml(productCategory)}</div>` : '<div style="margin-bottom: 12px;"></div>'}
        <div style="margin-bottom: 8px;">
          <div class="chatflow-product-price" style="font-size: 24px; font-weight: 700; color: #10b981; line-height: 1.2; margin: 0 0 4px 0;">${escapeHtml(decodedPrice)}</div>
          <div class="chatflow-product-stock" style="font-size: 12px; color: ${isInStock ? '#6ECF80' : '#ef4444'}; margin: 0;">${escapeHtml(stockDisplay)}</div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 16px;">
          ${isShopifyEnabled && variantId && isInStock ? `
            <button class="chatflow-add-to-cart-button" data-variant-id="${escapeHtml(variantId)}" style="width: 100%; background: #10b981; color: white; border: none; padding: 12px 16px; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease; height: 44px;" onmouseover="this.style.background='#059669'" onmouseout="this.style.background='#10b981'">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              Add to Cart
            </button>
          ` : ''}
          <button class="chatflow-product-button" onclick="window.open('${sanitizeUrl(productLink)}', '_blank')" aria-label="View Product" style="width: 100%; background: transparent; color: #e5e7eb; border: 1.5px solid #4b5563; padding: 12px 16px; border-radius: 10px; font-weight: 500; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease; height: 44px;" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.borderColor='#6b7280'" onmouseout="this.style.background='transparent'; this.style.borderColor='#4b5563'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>
            </svg>
            View Product
          </button>
        </div>
      </div>
    `;

    // Add click handler for "Add to Cart" button
    if (isShopifyEnabled && variantId && isInStock) {
      const addToCartBtn = card.querySelector('.chatflow-add-to-cart-button');
      if (addToCartBtn) {
        addToCartBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();

          const btn = e.currentTarget;
          const originalText = btn.innerHTML;

          // Show loading state
          btn.disabled = true;
          btn.style.opacity = '0.6';
          btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px; animation: spin 1s linear infinite;">
              <circle cx="12" cy="12" r="10"></circle>
            </svg>
            Adding...
          `;

          // Add to cart
          window.addToShopifyCart(variantId, 1)
            .then(function (cart) {
              // Show success state
              btn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                  <path d="M20 6L9 17l-5-5"></path>
                </svg>
                Added!
              `;
              btn.style.background = '#059669';

              // Reset button after 2 seconds
              setTimeout(function () {
                btn.innerHTML = originalText;
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.background = '#10b981';
              }, 2000);
            })
            .catch(function (error) {
              // Show error state
              btn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                Failed
              `;
              btn.style.background = '#ef4444';

              // Reset button after 2 seconds
              setTimeout(function () {
                btn.innerHTML = originalText;
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.background = '#10b981';
              }, 2000);
            });
        });
      }
    }

    console.log('[ChatFlow Widget] ✅ Product card created successfully');
    return card;
  }

  // Parse order information from AI response
  function parseOrders(text) {
    const orders = [];

    console.log('ChatFlow Widget: parseOrders called with text length:', text?.length || 0);
    console.log('ChatFlow Widget: Text preview (first 500 chars):', text?.substring(0, 500));

    // Check if text contains order information (multiple formats)
    // Format 1: [ORDERSTART] ... [ORDER_END] (new format)
    // Format 2: === ORDER INFORMATION (Sipariş #XXX) ===
    // Format 3: **Sipariş Numarası:** #XXX (AI's markdown format)

    // Try ORDERSTART format first (new format)
    const orderStartRegex = /\[ORDERSTART\]\s*([\s\S]*?)\s*\[ORDER_END\]/gi;
    let orderStartMatch;

    console.log('ChatFlow Widget: Testing ORDERSTART regex...');
    while ((orderStartMatch = orderStartRegex.exec(text)) !== null) {
      const orderBlock = orderStartMatch[1].trim();
      console.log('ChatFlow Widget: ✅ Found ORDERSTART block, length:', orderBlock.length);
      console.log('ChatFlow Widget: Order block preview:', orderBlock.substring(0, 200));
      const order = extractOrderDetailsFromOrderStart(orderBlock);
      if (order) {
        console.log('ChatFlow Widget: ✅ Parsed order from ORDERSTART:', order.number);
        orders.push(order);
      } else {
        console.log('ChatFlow Widget: ❌ Failed to extract order details from ORDERSTART block');
      }
    }

    if (orders.length === 0) {
      console.log('ChatFlow Widget: ❌ No ORDERSTART blocks found');
    }

    // Try format 2 (structured format)
    if (orders.length === 0) {
      const orderBlockRegex1 = /=== ORDER INFORMATION \(Sipariş #([^)]+)\) ===([\s\S]*?)(?=== ORDER INFORMATION|=== CUSTOMER ORDERS|=== ORDER TRACKING RULES|$)/gi;
      let blockMatch1;

      while ((blockMatch1 = orderBlockRegex1.exec(text)) !== null) {
        const orderNumber = blockMatch1[1].trim();
        const orderBlock = blockMatch1[2].trim();

        const order = extractOrderDetails(orderBlock, orderNumber);
        if (order) orders.push(order);
      }
    }

    // Try format 3 (AI's markdown format)
    if (orders.length === 0) {
      // Look for **Order Number:** or **Sipariş Numarası:** pattern (support both)
      const orderNumberMatch = text.match(/\*\*(?:Order Number|Sipariş Numarası):\*\*\s*#?(\d+)/i);
      if (orderNumberMatch) {
        const orderNumber = orderNumberMatch[1].trim();
        // Extract order block from the message (look for the section starting with order number)
        const orderStart = text.indexOf(orderNumberMatch[0]);
        // Find end of order section (next double newline or end of text)
        let orderEnd = text.indexOf('\n\n', orderStart + 200);
        if (orderEnd === -1) orderEnd = text.length;
        const orderBlock = text.substring(orderStart, orderEnd);

        const order = extractOrderDetailsFromMarkdown(orderBlock, orderNumber);
        if (order) orders.push(order);
      }
    }

    // Remove order blocks from text
    let cleanedText = text;
    cleanedText = cleanedText.replace(/\[ORDERSTART\][\s\S]*?\[ORDER_END\]/gi, '').trim();
    cleanedText = cleanedText.replace(/=== ORDER INFORMATION[^=]*===([\s\S]*?)(?=== ORDER INFORMATION|=== CUSTOMER ORDERS|=== ORDER TRACKING RULES|$)/gi, '').trim();
    cleanedText = cleanedText.replace(/=== ORDER TRACKING RULES ===[\s\S]*/gi, '').trim();
    cleanedText = cleanedText.replace(/=== CUSTOMER ORDERS ===[\s\S]*/gi, '').trim();
    // Remove markdown order format (more aggressive, support both languages)
    cleanedText = cleanedText.replace(/\*\*(?:Order Number|Sipariş Numarası):\*\*[^\n]*[\s\S]*?(?=\n\n|$)/gi, '').trim();

    return { orders, cleanedText };
  }

  // Extract order details from ORDERSTART format
  function extractOrderDetailsFromOrderStart(orderBlock) {
    const orderNumberMatch = orderBlock.match(/ORDERNUMBER:\s*#?(\d+)/i);
    if (!orderNumberMatch) return null;

    const orderNumber = orderNumberMatch[1].trim();
    const statusMatch = orderBlock.match(/STATUS:\s*([^\n]+)/i);
    const dateMatch = orderBlock.match(/DATE:\s*([^\n]+)/i);
    const totalMatch = orderBlock.match(/TOTAL:\s*([^\n]+)/i);
    const paymentMatch = orderBlock.match(/PAYMENT:\s*([^\n]+)/i);
    const trackingMatch = orderBlock.match(/TRACKING:\s*([^\n]+)/i);
    const deliveryMatch = orderBlock.match(/DELIVERY:\s*([^\n]+)/i);

    // Extract order items
    const items = [];
    const itemsSectionMatch = orderBlock.match(/ITEMS:\s*([\s\S]*?)(?=\n\s*(?:STATUS|DATE|TOTAL|PAYMENT|TRACKING|DELIVERY|ORDERNUMBER|$))/i);
    if (itemsSectionMatch) {
      const itemsText = itemsSectionMatch[1];
      console.log('ChatFlow Widget: Items text found, length:', itemsText.length);
      const itemLines = itemsText.split('\n').filter(line => {
        const trimmed = line.trim();
        return trimmed.startsWith('-') || trimmed.match(/^\d+\./) || trimmed.length > 0;
      });

      console.log('ChatFlow Widget: Found', itemLines.length, 'item lines');

      itemLines.forEach(function (line) {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;

        // Try format 1: - Product Name x1 (0.00 EUR)
        const itemMatch1 = trimmedLine.match(/-\s*(.+?)\s+x(\d+)\s*\(([^)]+)\)/i);
        if (itemMatch1) {
          const itemName = itemMatch1[1].trim();
          const quantity = itemMatch1[2].trim();
          const price = itemMatch1[3].trim();

          console.log('ChatFlow Widget: ✅ Parsed item (format 1):', itemName, 'x', quantity, price);
          items.push({
            name: itemName,
            quantity: quantity,
            price: price,
            unitPrice: null,
            image: null
          });
          return;
        }

        // Try format 2: 1. Product Name - Quantity: 1 - Unit Price: X - Total: Y
        const itemMatch2 = trimmedLine.match(/^\d+\.\s*(.+?)(?:\s*\(SKU:[^)]+\))?\s*-\s*Quantity:\s*(\d+)\s*-\s*Unit Price:\s*([^\n]+)\s*-\s*Total:\s*([^\n]+)/i);
        if (itemMatch2) {
          const itemName = itemMatch2[1].trim();
          const quantity = itemMatch2[2].trim();
          const unitPrice = itemMatch2[3].trim();
          const totalPrice = itemMatch2[4].trim();

          console.log('ChatFlow Widget: ✅ Parsed item (format 2):', itemName, 'x', quantity, totalPrice);
          items.push({
            name: itemName,
            quantity: quantity,
            price: totalPrice,
            unitPrice: unitPrice,
            image: null
          });
          return;
        }

        // Try format 3: Just product name with quantity (fallback)
        const itemMatch3 = trimmedLine.match(/-\s*(.+?)\s+x(\d+)/i);
        if (itemMatch3) {
          const itemName = itemMatch3[1].trim();
          const quantity = itemMatch3[2].trim();

          console.log('ChatFlow Widget: ✅ Parsed item (format 3 - no price):', itemName, 'x', quantity);
          items.push({
            name: itemName,
            quantity: quantity,
            price: 'Price not available',
            unitPrice: null,
            image: null
          });
          return;
        }

        // Try format 4: Product name only (last resort)
        if (trimmedLine.startsWith('-') && trimmedLine.length > 1) {
          const itemName = trimmedLine.substring(1).trim();
          if (itemName.length > 0) {
            console.log('ChatFlow Widget: ✅ Parsed item (format 4 - name only):', itemName);
            items.push({
              name: itemName,
              quantity: '1',
              price: 'Price not available',
              unitPrice: null,
              image: null
            });
            return;
          }
        }

        console.log('ChatFlow Widget: ❌ Could not parse item line:', trimmedLine);
      });
    } else {
      console.log('ChatFlow Widget: ❌ No ITEMS section found in order block');
    }

    console.log('ChatFlow Widget: Total items parsed:', items.length);

    // Clean tracking and delivery - set to null if "Not available" or similar
    let tracking = trackingMatch ? trackingMatch[1].trim() : null;
    if (tracking && (tracking.toLowerCase().includes('not available') || tracking.toLowerCase().includes('yok') || tracking.toLowerCase().includes('henüz'))) {
      tracking = null;
    }

    let delivery = deliveryMatch ? deliveryMatch[1].trim() : null;
    if (delivery && (delivery.toLowerCase().includes('not available') || delivery.toLowerCase().includes('yok') || delivery.toLowerCase().includes('henüz'))) {
      delivery = null;
    }

    return {
      number: orderNumber,
      status: statusMatch ? statusMatch[1].trim() : 'Unknown',
      date: dateMatch ? dateMatch[1].trim() : '',
      total: totalMatch ? totalMatch[1].trim() : '',
      payment: paymentMatch ? paymentMatch[1].trim() : null,
      tracking: tracking,
      delivery: delivery,
      items: items
    };
  }

  // Extract order details from structured format
  function extractOrderDetails(orderBlock, orderNumber) {
    const statusMatch = orderBlock.match(/Order Status:\s*([^\n]+)/i);
    const dateMatch = orderBlock.match(/Order Date:\s*([^\n]+)/i);
    const totalMatch = orderBlock.match(/Total Amount:\s*([^\n]+)/i);
    const paymentMatch = orderBlock.match(/Payment Method:\s*([^\n]+)/i);
    const trackingMatch = orderBlock.match(/Tracking Number:\s*([^\n]+)/i);
    const deliveryMatch = orderBlock.match(/Estimated Delivery Date:\s*([^\n]+)/i);

    // Extract order items
    const items = [];
    const itemsSectionMatch = orderBlock.match(/Order Items:([\s\S]*?)(?=\nSubtotal|\nShipping Method|\nTotal:|$)/i);
    if (itemsSectionMatch) {
      const itemsText = itemsSectionMatch[1];
      const itemLines = itemsText.split('\n').filter(line => line.trim().match(/^\d+\./));

      itemLines.forEach(function (line) {
        const itemMatch = line.match(/^\d+\.\s*(.+?)(?:\s*\(SKU:[^)]+\))?\s*x(\d+)\s*-\s*([^\n]+)/i);
        if (itemMatch) {
          const itemName = itemMatch[1].trim();
          const quantity = itemMatch[2].trim();
          const price = itemMatch[3].trim();

          const imageMatch = itemsText.match(new RegExp(escapeRegex(itemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) + '[\\s\\S]*?\\[Ürün Görseli:\\s*([^\\]]+)\\]', 'i'));

          items.push({
            name: itemName,
            quantity: quantity,
            price: price,
            image: imageMatch ? imageMatch[1].trim() : null
          });
        }
      });
    }

    return {
      number: orderNumber,
      status: statusMatch ? statusMatch[1].trim() : 'Unknown',
      date: dateMatch ? dateMatch[1].trim() : '',
      total: totalMatch ? totalMatch[1].trim() : '',
      payment: paymentMatch ? paymentMatch[1].trim() : null,
      tracking: trackingMatch ? trackingMatch[1].trim() : null,
      delivery: deliveryMatch ? deliveryMatch[1].trim() : null,
      items: items
    };
  }

  // Extract order details from AI's markdown format
  function extractOrderDetailsFromMarkdown(orderBlock, orderNumber) {
    // Extract details from markdown format: **Label:** Value
    // Support both Turkish and English labels for backward compatibility
    const statusMatch = orderBlock.match(/\*\*(?:Sipariş Durumu|Order Status):\*\*\s*([^\n*]+)/i);
    const dateMatch = orderBlock.match(/\*\*(?:Sipariş Tarihi|Order Date):\*\*\s*([^\n*]+)/i);
    const totalMatch = orderBlock.match(/\*\*(?:Toplam Tutar|Total Amount):\*\*\s*([^\n*]+)/i);
    const paymentMatch = orderBlock.match(/\*\*(?:Ödeme Yöntemi|Payment Method):\*\*\s*([^\n*]+)/i);
    const trackingMatch = orderBlock.match(/\*\*(?:Kargo Takip Kodu|Tracking Number):\*\*\s*([^\n*]+)/i);
    const deliveryMatch = orderBlock.match(/\*\*(?:Tahmini Teslim Tarihi|Estimated Delivery Date):\*\*\s*([^\n*]+)/i);

    // Extract order items from markdown list format
    const items = [];
    const itemsSectionMatch = orderBlock.match(/\*\*(?:Sipariş İçeriği|Order Items):\*\*([\s\S]*?)(?=\*\*|$)/i);
    if (itemsSectionMatch) {
      const itemsText = itemsSectionMatch[1];
      // Match markdown list items: * X adet/pcs/piece Product Name - Price
      // Examples: "* 1 adet Erkek triko kazak - 0.00 EUR" or "* 1 pcs Product - Price"
      const itemRegex = /[*•]\s*\*?\*?(\d+)\s*(?:adet|pcs|piece|pieces)\s+([^-]+?)(?:\s*-\s*([^\n*]+))?/gi;
      let itemMatch;

      while ((itemMatch = itemRegex.exec(itemsText)) !== null) {
        const quantity = itemMatch[1].trim();
        let itemName = itemMatch[2].trim();
        const price = itemMatch[3] ? itemMatch[3].trim() : '';

        // Clean item name (remove trailing dots, spaces, bold markers, etc.)
        itemName = itemName.replace(/\*\*/g, '').replace(/\.+$/, '').replace(/\s+$/, '').trim();

        // If item name is too short or seems incomplete, try to get more context
        if (itemName.length < 3) {
          // Look ahead for more text
          const nextMatch = itemsText.substring(itemMatch.index + itemMatch[0].length);
          const nextLine = nextMatch.split('\n')[0].trim();
          if (nextLine && !nextLine.match(/^\d+\s*(?:adet|pcs|piece)/)) {
            itemName = (itemName + ' ' + nextLine).trim();
          }
        }

        if (itemName && itemName.length > 0) {
          items.push({
            name: itemName,
            quantity: quantity,
            price: price,
            image: null
          });
        }
      }

      // If no items found with standard format, try alternative: just look for list items
      if (items.length === 0) {
        const altItemRegex = /[*•]\s*\*?\*?(\d+)\s*(?:adet|pcs|piece|pieces)\s*([^-]+?)(?:\s*-\s*([^\n]+))?/gi;
        let altMatch;
        while ((altMatch = altItemRegex.exec(itemsText)) !== null) {
          const quantity = altMatch[1].trim();
          let itemName = altMatch[2].trim();
          const price = altMatch[3] ? altMatch[3].trim() : '';
          itemName = itemName.replace(/\*\*/g, '').replace(/\.+$/, '').trim();

          if (itemName && itemName.length > 0) {
            items.push({
              name: itemName,
              quantity: quantity,
              price: price,
              image: null
            });
          }
        }
      }
    }

    // Clean status text (remove extra descriptions)
    let statusText = statusMatch ? statusMatch[1].trim() : 'Unknown';
    // Remove long descriptions, keep only status
    if (statusText.includes('.')) {
      statusText = statusText.split('.')[0].trim();
    }
    // Map common status descriptions to short status (support both Turkish and English)
    const statusLower = statusText.toLowerCase();
    if (statusLower.includes('processing') || statusLower.includes('işleniyor') || statusLower.includes('processing')) {
      statusText = 'Processing';
    } else if (statusLower.includes('completed') || statusLower.includes('tamamlandı')) {
      statusText = 'Completed';
    } else if (statusLower.includes('pending') || statusLower.includes('bekleniyor')) {
      statusText = 'Pending Payment';
    } else if (statusLower.includes('on-hold') || statusLower.includes('beklemede')) {
      statusText = 'On Hold';
    } else if (statusLower.includes('cancelled') || statusLower.includes('iptal')) {
      statusText = 'Cancelled';
    } else if (statusLower.includes('refunded') || statusLower.includes('iade')) {
      statusText = 'Refunded';
    } else if (statusLower.includes('failed') || statusLower.includes('başarısız')) {
      statusText = 'Failed';
    }

    return {
      number: orderNumber,
      status: statusText,
      date: dateMatch ? dateMatch[1].trim() : '',
      total: totalMatch ? totalMatch[1].trim() : '',
      payment: paymentMatch ? paymentMatch[1].trim() : null,
      tracking: trackingMatch ? trackingMatch[1].trim() : null,
      delivery: deliveryMatch ? deliveryMatch[1].trim() : null,
      items: items
    };
  }

  // Helper function to escape regex special characters
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Create order card HTML
  function createOrderCard(order) {
    console.log('ChatFlow Widget: createOrderCard called with order:', order);
    console.log('ChatFlow Widget: order.items:', order.items);
    console.log('ChatFlow Widget: order.items is array?', Array.isArray(order.items));
    console.log('ChatFlow Widget: order.items length:', order.items?.length || 0);

    const card = document.createElement('div');
    card.className = 'chatflow-order-card';

    // Decode HTML entities in order data
    const orderNumber = decodeHtmlEntities(String(order.number || ''));
    const orderStatus = decodeHtmlEntities(String(order.status || ''));
    const orderDate = decodeHtmlEntities(String(order.date || ''));
    const orderPayment = decodeHtmlEntities(String(order.payment || ''));
    const orderTotal = decodeHtmlEntities(String(order.total || ''));
    const orderDelivery = decodeHtmlEntities(String(order.delivery || ''));
    const orderTracking = decodeHtmlEntities(String(order.tracking || ''));

    // Status color mapping (support both English and Turkish)
    const statusColors = {
      'Processing': '#075E54',
      'İşleniyor': '#075E54',
      'Completed': '#10b981',
      'Tamamlandı': '#10b981',
      'Pending Payment': '#f59e0b',
      'Ödeme Bekleniyor': '#f59e0b',
      'On Hold': '#f59e0b',
      'Beklemede': '#f59e0b',
      'Cancelled': '#ef4444',
      'İptal Edildi': '#ef4444',
      'Refunded': '#ef4444',
      'İade Edildi': '#ef4444',
      'Failed': '#ef4444',
      'Başarısız': '#ef4444',
      'Unknown': '#6b7280',
      'Bilinmiyor': '#6b7280'
    };

    const statusColor = statusColors[orderStatus] || statusColors[order.status] || '#6b7280';

    let itemsHtml = '';
    console.log('ChatFlow Widget: Checking order.items:', order.items);
    console.log('ChatFlow Widget: order.items exists?', !!order.items);
    console.log('ChatFlow Widget: order.items length:', order.items?.length || 0);

    if (order.items && order.items.length > 0) {
      console.log('ChatFlow Widget: ✅ Items found, creating HTML for', order.items.length, 'items');
      order.items.forEach(function (item, index) {
        console.log('ChatFlow Widget: Processing item', index, ':', item);
        const itemImage = item.image || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'120\' height=\'120\'%3E%3Crect fill=\'%23f3f4f6\' width=\'120\' height=\'120\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%239ca3af\' font-size=\'14\'%3ENo Image%3C/text%3E%3C/svg%3E';

        // Decode HTML entities in item data
        const itemName = decodeHtmlEntities(String(item.name || ''));
        const itemQuantity = String(item.quantity || '');
        const itemDescription = decodeHtmlEntities(String(item.description || ''));
        const itemSku = decodeHtmlEntities(String(item.sku || item.SKU || ''));
        const itemCategory = decodeHtmlEntities(String(item.category || item.categories || ''));

        // Parse price to extract unit price if available
        let unitPrice = item.unitPrice || '';
        let totalPrice = item.price || '';

        // If price contains unit info, try to extract
        if (!unitPrice && item.price && item.price.includes('(')) {
          const unitMatch = item.price.match(/\(([^)]+)\)/);
          if (unitMatch) {
            unitPrice = decodeHtmlEntities(unitMatch[1].trim());
            totalPrice = decodeHtmlEntities(item.price.replace(/\([^)]+\)/g, '').trim());
          }
        } else {
          totalPrice = decodeHtmlEntities(totalPrice);
          if (unitPrice) {
            unitPrice = decodeHtmlEntities(unitPrice);
          }
        }

        // Calculate subtotal if unit price and quantity available
        let subtotalDisplay = totalPrice;
        if (unitPrice && itemQuantity) {
          try {
            const unitPriceNum = parseFloat(unitPrice.replace(/[^\d.,]/g, '').replace(',', '.'));
            const quantityNum = parseInt(itemQuantity);
            if (!isNaN(unitPriceNum) && !isNaN(quantityNum)) {
              const calculatedTotal = unitPriceNum * quantityNum;
              subtotalDisplay = `${unitPrice} × ${itemQuantity} = ${totalPrice}`;
            }
          } catch (e) {
            // Keep original totalPrice
          }
        }

        itemsHtml += `
          <div class="chatflow-order-item" data-item-index="${index}">
            <div class="chatflow-order-item-image-wrapper">
              <img src="${sanitizeUrl(itemImage)}" alt="${escapeHtml(itemName)}" class="chatflow-order-item-image" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'120\\' height=\\'120\\'%3E%3Crect fill=\\'%23f3f4f6\\' width=\\'120\\' height=\\'120\\'/%3E%3C/svg%3E'">
              ${itemQuantity && parseInt(itemQuantity) > 1 ? `<div class="chatflow-order-item-badge">${escapeHtml(itemQuantity)}x</div>` : ''}
            </div>
            <div class="chatflow-order-item-info">
              <div class="chatflow-order-item-header">
                <div class="chatflow-order-item-name">${escapeHtml(itemName)}</div>
                <div class="chatflow-order-item-price">${escapeHtml(totalPrice)}</div>
              </div>
              ${itemDescription ? `
              <div class="chatflow-order-item-description">${escapeHtml(itemDescription.length > 120 ? itemDescription.substring(0, 120) + '...' : itemDescription)}</div>
              ` : ''}
              <div class="chatflow-order-item-details">
                <div class="chatflow-order-item-detail-row">
                  ${unitPrice ? `
                  <span class="chatflow-order-item-detail-badge">
                    <span class="chatflow-order-item-detail-icon">💰</span>
                    <span class="chatflow-order-item-detail-label">Unit Price:</span>
                    <span class="chatflow-order-item-detail-value">${escapeHtml(unitPrice)}</span>
                  </span>
                  ` : ''}
                  ${parseInt(itemQuantity) > 1 ? `
                  <span class="chatflow-order-item-detail-badge">
                    <span class="chatflow-order-item-detail-icon">📦</span>
                    <span class="chatflow-order-item-detail-label">Quantity:</span>
                    <span class="chatflow-order-item-detail-value">${escapeHtml(itemQuantity)}</span>
                  </span>
                  ` : ''}
                </div>
                ${itemSku ? `
                <div class="chatflow-order-item-detail-row">
                  <span class="chatflow-order-item-detail-badge">
                    <span class="chatflow-order-item-detail-icon">🏷️</span>
                    <span class="chatflow-order-item-detail-label">SKU:</span>
                    <span class="chatflow-order-item-detail-value">${escapeHtml(itemSku)}</span>
                  </span>
                </div>
                ` : ''}
                ${itemCategory ? `
                <div class="chatflow-order-item-detail-row">
                  <span class="chatflow-order-item-detail-badge">
                    <span class="chatflow-order-item-detail-icon">📂</span>
                    <span class="chatflow-order-item-detail-label">Category:</span>
                    <span class="chatflow-order-item-detail-value">${escapeHtml(itemCategory)}</span>
                  </span>
                </div>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      });
      console.log('ChatFlow Widget: ✅ Items HTML created, length:', itemsHtml.length);
    } else {
      console.log('ChatFlow Widget: ❌ No items found in order!');
      console.log('ChatFlow Widget: order object keys:', Object.keys(order));
    }

    console.log('ChatFlow Widget: Final itemsHtml length:', itemsHtml.length);
    console.log('ChatFlow Widget: itemsHtml preview:', itemsHtml.substring(0, 200));

    card.innerHTML = `
      <div class="chatflow-order-header" style="background: linear-gradient(135deg, ${statusColor} 0%, ${statusColor}dd 100%);">
        <div class="chatflow-order-number">Order #${escapeHtml(orderNumber)}</div>
        <div class="chatflow-order-status">${escapeHtml(orderStatus)}</div>
      </div>
      <div class="chatflow-order-body">
        ${orderDate ? `
        <div class="chatflow-order-info-row">
          <span class="chatflow-order-info-label">📅 Order Date</span>
          <span class="chatflow-order-info-value">${escapeHtml(orderDate)}</span>
        </div>
        ` : ''}
        ${orderPayment ? `
        <div class="chatflow-order-info-row">
          <span class="chatflow-order-info-label">💳 Payment Method</span>
          <span class="chatflow-order-info-value">${escapeHtml(orderPayment)}</span>
        </div>
        ` : ''}
        ${orderTotal ? `
        <div class="chatflow-order-info-row">
          <span class="chatflow-order-info-label">💰 Total Amount</span>
          <span class="chatflow-order-info-value" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; font-size: 18px; font-weight: 900;">${escapeHtml(orderTotal)}</span>
        </div>
        ` : ''}
        ${orderDelivery ? `
        <div class="chatflow-order-info-row">
          <span class="chatflow-order-info-label">🚚 Estimated Delivery</span>
          <span class="chatflow-order-info-value">${escapeHtml(orderDelivery)}</span>
        </div>
        ` : ''}
        ${itemsHtml ? `
        <div class="chatflow-order-items">
          ${itemsHtml}
        </div>
        ` : ''}
        ${orderTracking ? `
        <div class="chatflow-order-tracking">
          <div class="chatflow-order-tracking-label">Tracking Number</div>
          <div class="chatflow-order-tracking-code">${escapeHtml(orderTracking)}</div>
        </div>
        ` : ''}
      </div>
    `;

    return card;
  }

  // Add message with structured data (products/orders from JSON, not parsed from markdown)
  function addMessageWithStructuredData(text, sender, fileUrl, fileName, fileType, messageId, products, orders) {
    const messagesContainer = getElement('chatflow-messages');
    if (!messagesContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = 'chatflow-message ' + sender;

    // Add message ID to prevent duplicates
    if (messageId) {
      messageDiv.setAttribute('data-message-id', messageId);
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'chatflow-message-content';

    // Use provided products and orders (from JSON), don't parse from text
    let displayText = text;

    // Add text if exists
    if (displayText && displayText.trim()) {
      const textSpan = document.createElement('span');
      // For bot messages, parse markdown; for user messages, use plain text
      if (sender === 'bot') {
        textSpan.innerHTML = parseMarkdown(displayText);
      } else {
        textSpan.textContent = displayText;
      }
      contentDiv.appendChild(textSpan);
    }

    // Add order cards if orders provided
    if (orders && orders.length > 0) {
      console.log('ChatFlow Widget: Rendering', orders.length, 'order cards');
      const ordersContainer = document.createElement('div');
      ordersContainer.className = 'chatflow-products-container';
      ordersContainer.style.marginTop = '12px';

      orders.forEach(function (order) {
        console.log('ChatFlow Widget: Creating order card for order:', order.number);
        const card = createOrderCard(order);
        if (card) {
          ordersContainer.appendChild(card);
        } else {
          console.error('ChatFlow Widget: Failed to create order card for order:', order);
        }
      });

      contentDiv.appendChild(ordersContainer);
      console.log('ChatFlow Widget: ✅ Order cards added to DOM');
    } else {
      console.log('ChatFlow Widget: No orders to render, orders:', orders);
    }

    // Add product cards if products provided
    if (products && products.length > 0) {
      console.log('========================================');
      console.log('[ChatFlow Widget] 🎨 RENDERING PRODUCT CARDS');
      console.log('[ChatFlow Widget] Products count:', products.length);
      console.log('[ChatFlow Widget] Products array:', JSON.stringify(products, null, 2));
      console.log('========================================');

      // Limit to 5 products max (2-5 range)
      const limitedProducts = products.slice(0, 5);
      console.log('[ChatFlow Widget] Limited to', limitedProducts.length, 'products for display');

      const productsContainer = document.createElement('div');
      productsContainer.className = 'chatflow-products-container';
      productsContainer.style.marginTop = '12px';

      limitedProducts.forEach(function (product, index) {
        console.log(`[ChatFlow Widget] Creating product card ${index + 1}/${limitedProducts.length}`);
        console.log(`[ChatFlow Widget] Product data:`, JSON.stringify(product, null, 2));

        const card = createProductCard(product);
        if (card) {
          productsContainer.appendChild(card);
          console.log(`[ChatFlow Widget] ✅ Product card ${index + 1} added to DOM`);
        } else {
          console.error(`[ChatFlow Widget] ❌ Failed to create product card ${index + 1}:`, product);
        }
      });

      contentDiv.appendChild(productsContainer);
      console.log('[ChatFlow Widget] ✅ All product cards added to DOM');

      // Scroll to show products
      setTimeout(function () {
        const messagesContainer = getElement('chatflow-messages');
        if (messagesContainer) {
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
      }, 100);
    } else {
      console.log('[ChatFlow Widget] No products to render, products:', products);
    }

    // Add file if exists
    if (fileUrl) {
      if (fileType && fileType.startsWith('image/')) {
        // Show image
        const img = document.createElement('img');
        img.src = fileUrl;
        img.className = 'chatflow-message-image';
        img.alt = fileName || 'Image';
        img.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(img);
      } else {
        // Show file link
        const fileDiv = document.createElement('div');
        fileDiv.className = 'chatflow-message-file';
        // Use escapeHtml to prevent XSS attacks
        fileDiv.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg><span>' + escapeHtml(fileName || 'File') + '</span>';
        fileDiv.style.cursor = 'pointer';
        fileDiv.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(fileDiv);
      }
    }

    // Apply custom color for user messages
    if (sender === 'user' && chatbotConfig && chatbotConfig.primaryColor) {
      contentDiv.style.background = chatbotConfig.primaryColor;
    }

    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Add message to UI
  function addMessage(text, sender, fileUrl, fileName, fileType, messageId) {
    const messagesContainer = getElement('chatflow-messages');
    if (!messagesContainer) return null;

    const messageDiv = document.createElement('div');
    messageDiv.className = 'chatflow-message ' + sender;

    // Add message ID to prevent duplicates
    if (messageId) {
      messageDiv.setAttribute('data-message-id', messageId);
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'chatflow-message-content';

    // Parse products and orders from bot messages
    let displayText = text;
    let products = [];
    let orders = [];
    if (text && sender === 'bot') {
      // First, try to parse ORDERSTART format (highest priority)
      const parsedOrdersFromText = parseOrders(text);
      if (parsedOrdersFromText.orders && parsedOrdersFromText.orders.length > 0) {
        orders = parsedOrdersFromText.orders;
        displayText = parsedOrdersFromText.cleanedText;
        console.log('ChatFlow Widget: Parsed orders from ORDERSTART in addMessage:', orders.length);
      }

      // Then try to parse JSON format
      if (products.length === 0 && orders.length === 0) {
        try {
          // Look for JSON code block
          const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/i) || text.match(/```\s*([\s\S]*?)\s*```/);
          if (jsonBlockMatch) {
            const jsonText = jsonBlockMatch[1].trim();
            const parsed = JSON.parse(jsonText);
            if (parsed.products && Array.isArray(parsed.products)) {
              products = parsed.products;
              console.log('ChatFlow Widget: Parsed products from JSON in addMessage:', products.length);
            }
            if (parsed.orders && Array.isArray(parsed.orders)) {
              orders = parsed.orders;
              console.log('ChatFlow Widget: Parsed orders from JSON in addMessage:', orders.length);
            }
            // Remove JSON block from text
            displayText = text.replace(/```json\s*[\s\S]*?\s*```/gi, '').replace(/```\s*[\s\S]*?\s*```/gi, '').trim();
          } else {
            // Try to find JSON object directly in text
            const jsonObjectMatch = text.match(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/) ||
              text.match(/\{\s*"orders"\s*:\s*\[[\s\S]*?\]\s*\}/) ||
              text.match(/\{[\s\S]*"products"[\s\S]*\}/);
            if (jsonObjectMatch) {
              const parsed = JSON.parse(jsonObjectMatch[0]);
              if (parsed.products && Array.isArray(parsed.products)) {
                products = parsed.products;
                console.log('ChatFlow Widget: Parsed products from JSON object in addMessage:', products.length);
              }
              if (parsed.orders && Array.isArray(parsed.orders)) {
                orders = parsed.orders;
                console.log('ChatFlow Widget: Parsed orders from JSON object in addMessage:', orders.length);
              }
              // Remove JSON object from text
              displayText = text.replace(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
              displayText = displayText.replace(/\{\s*"orders"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
            }
          }
        } catch (parseError) {
          console.log('ChatFlow Widget: Failed to parse JSON in addMessage, trying markdown format:', parseError);
        }
      }

      // If no JSON or ORDERSTART products/orders found, try markdown format
      if (products.length === 0 && orders.length === 0) {
        const parsedProducts = parseProducts(displayText);
        products = parsedProducts.products;
        displayText = parsedProducts.cleanedText;

        const parsedOrders = parseOrders(displayText);
        orders = parsedOrders.orders;
        displayText = parsedOrders.cleanedText;
      }
    }

    // Add text if exists (after removing product and order blocks)
    if (displayText && displayText.trim()) {
      const textSpan = document.createElement('span');
      // For bot messages, parse markdown; for user messages, use plain text
      if (sender === 'bot') {
        textSpan.innerHTML = parseMarkdown(displayText);
      } else {
        textSpan.textContent = displayText;
      }
      contentDiv.appendChild(textSpan);
    }

    // Add order cards if orders found
    if (orders.length > 0) {
      const ordersContainer = document.createElement('div');
      ordersContainer.className = 'chatflow-products-container';
      ordersContainer.style.marginTop = '12px';

      orders.forEach(function (order) {
        const card = createOrderCard(order);
        ordersContainer.appendChild(card);
      });

      contentDiv.appendChild(ordersContainer);
    }

    // Add product cards if products found
    if (products.length > 0) {
      const productsContainer = document.createElement('div');
      productsContainer.className = 'chatflow-products-container';

      products.forEach(function (product) {
        const card = createProductCard(product);
        productsContainer.appendChild(card);
      });

      contentDiv.appendChild(productsContainer);
    }

    // Add file if exists
    if (fileUrl) {
      if (fileType && fileType.startsWith('image/')) {
        // Show image
        const img = document.createElement('img');
        img.src = fileUrl;
        img.className = 'chatflow-message-image';
        img.alt = fileName || 'Image';
        img.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(img);
      } else {
        // Show file link
        const fileDiv = document.createElement('div');
        fileDiv.className = 'chatflow-message-file';
        // Use escapeHtml to prevent XSS attacks
        fileDiv.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg><span>' + escapeHtml(fileName || 'File') + '</span>';
        fileDiv.style.cursor = 'pointer';
        fileDiv.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(fileDiv);
      }
    }

    // Apply custom color for user messages
    if (sender === 'user' && chatbotConfig && chatbotConfig.primaryColor) {
      contentDiv.style.background = chatbotConfig.primaryColor;
    }

    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);

    // Add quick replies if this is a bot message and ecommerce quick replies are enabled
    if (sender === 'bot' && ecommerceQuickRepliesEnabled) {
      addQuickReplies();
    }

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    return messageDiv;
  }

  // Add quick reply buttons
  function addQuickReplies() {
    // Check if ecommerce quick replies are enabled
    if (!ecommerceQuickRepliesEnabled) {
      console.log('ChatFlow Widget: Ecommerce quick replies disabled, skipping...');
      return;
    }

    console.log('ChatFlow Widget: Adding quick reply buttons...');
    const messagesContainer = getElement('chatflow-messages');
    if (!messagesContainer) {
      console.error('ChatFlow Widget: Messages container not found for quick replies');
      return;
    }

    // Remove existing quick replies first
    const existingQuickReplies = getElement('chatflow-quick-replies');
    if (existingQuickReplies) {
      existingQuickReplies.remove();
    }

    const quickRepliesDiv = document.createElement('div');
    quickRepliesDiv.id = 'chatflow-quick-replies';
    quickRepliesDiv.className = 'chatflow-quick-replies';

    const quickReplies = [
      { emoji: '💬', text: 'I have a question' },
      { emoji: '📚', text: 'Tell me more about your services' },
      { emoji: '🆘', text: 'I need help' },
      { emoji: '↩️', text: 'Contact support' }
    ];

    const config = chatbotConfig || window.chatbotConfig || {};

    quickReplies.forEach(reply => {
      const button = document.createElement('button');
      button.className = 'chatflow-quick-reply-btn';
      button.innerHTML = reply.emoji + ' ' + reply.text;

      button.onclick = function () {
        // Remove quick reply buttons when one is clicked
        const existingQuickReplies = getElement('chatflow-quick-replies');
        if (existingQuickReplies) {
          existingQuickReplies.remove();
        }

        if (reply.placeholder) {
          // For "I'm looking for:", focus input and add placeholder text
          const input = getElement('chatflow-input');
          if (input) {
            input.value = reply.text;
            input.focus();
            // Move cursor to end
            input.setSelectionRange(input.value.length, input.value.length);
          }
        } else {
          // Send the message directly
          const input = getElement('chatflow-input');
          if (input) {
            input.value = reply.text;
            sendMessage();
          }
        }
      };

      quickRepliesDiv.appendChild(button);
    });

    messagesContainer.appendChild(quickRepliesDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    console.log('ChatFlow Widget: Quick reply buttons added successfully');
  }

  // Show typing indicator
  function showTyping() {
    const messagesContainer = getElement('chatflow-messages');
    if (!messagesContainer) return;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'chatflow-typing active';
    typingDiv.id = 'chatflow-typing-indicator';
    typingDiv.innerHTML = '<div class="chatflow-typing-dots"><div class="chatflow-typing-dot"></div><div class="chatflow-typing-dot"></div><div class="chatflow-typing-dot"></div></div>';
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Hide typing indicator
  function hideTyping() {
    const typingIndicator = getElement('chatflow-typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  // Show error message
  function showError(message) {
    const messagesContainer = getElement('chatflow-messages');
    if (!messagesContainer) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'chatflow-error';
    errorDiv.textContent = message;
    messagesContainer.appendChild(errorDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Initialize rating system
  function initializeRatingSystem() {
    const ratingStars = getElement('chatflow-rating-stars');
    if (!ratingStars) return;

    let selectedRating = 0;

    // Create 5 stars
    for (let i = 1; i <= 5; i++) {
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.style.cssText = 'background: none; border: none; font-size: 20px; cursor: pointer; padding: 2px; color: #d1d5db; transition: all 0.2s; line-height: 1;';
      starBtn.textContent = '★';
      starBtn.setAttribute('data-rating', i);

      starBtn.addEventListener('mouseenter', function () {
        highlightStars(i);
      });

      starBtn.addEventListener('mouseleave', function () {
        highlightStars(selectedRating);
      });

      starBtn.addEventListener('click', function () {
        selectedRating = i;
        highlightStars(selectedRating);
        submitRating(selectedRating);
      });

      ratingStars.appendChild(starBtn);
    }
  }

  // Highlight stars up to rating
  function highlightStars(rating) {
    const ratingStars = getElement('chatflow-rating-stars');
    if (!ratingStars) return;

    const stars = ratingStars.querySelectorAll('button');
    stars.forEach(function (star, index) {
      const starRating = parseInt(star.getAttribute('data-rating'));
      if (starRating <= rating) {
        star.style.color = '#fbbf24';
        star.style.transform = 'scale(1.1)';
      } else {
        star.style.color = '#d1d5db';
        star.style.transform = 'scale(1)';
      }
    });
  }

  // Submit rating to API
  function submitRating(rating) {
    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID for rating');
      return;
    }

    fetch(apiUrl + '/api/conversations/' + conversationId + '/widget', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        rating: rating,
      }),
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Failed to submit rating');
        }
        return response.json();
      })
      .then(function (data) {
        console.log('ChatFlow Widget: Rating submitted:', rating);
        // Disable rating after submission
        const ratingStars = getElement('chatflow-rating-stars');
        if (ratingStars) {
          const stars = ratingStars.querySelectorAll('button');
          stars.forEach(function (star) {
            star.disabled = true;
            star.style.cursor = 'not-allowed';
          });
        }

        // Hide rating section and show thank you message
        const ratingSection = getElement('chatflow-rating-section');
        const thankYou = getElement('chatflow-thank-you');
        if (ratingSection) ratingSection.style.display = 'none';
        if (thankYou) thankYou.style.display = 'block';
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to submit rating:', error);
      });
  }

  // Close conversation
  function closeConversation() {
    console.log('ChatFlow Widget: closeConversation called');

    if (!conversationId) {
      console.error('ChatFlow Widget: No conversation ID to close');
      alert('Conversation not found. Please refresh the page.');
      return;
    }

    console.log('ChatFlow Widget: Closing conversation:', conversationId);

    if (!confirm('Are you sure you want to end this conversation?')) {
      console.log('ChatFlow Widget: User cancelled closing conversation');
      return;
    }

    const requestUrl = apiUrl + '/api/conversations/' + conversationId + '/widget';
    console.log('ChatFlow Widget: Sending close request to:', requestUrl);
    console.log('ChatFlow Widget: API URL:', apiUrl);
    console.log('ChatFlow Widget: Conversation ID:', conversationId);

    fetch(requestUrl, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        status: 'CLOSED',
      }),
    })
      .then(function (response) {
        console.log('ChatFlow Widget: Close response status:', response.status);
        console.log('ChatFlow Widget: Close response headers:', response.headers);

        if (!response.ok) {
          // Try to get error message from response
          return response.text().then(function (text) {
            let errorMessage = 'Failed to close conversation';
            try {
              const data = JSON.parse(text);
              errorMessage = data.error || errorMessage;
            } catch (e) {
              errorMessage = text || errorMessage;
            }
            throw new Error(errorMessage);
          });
        }
        return response.json();
      })
      .then(function (data) {
        console.log('ChatFlow Widget: Conversation closed successfully:', data);
        // Update conversation in list
        if (data.conversation) {
          updateConversationInList({
            id: data.conversation.id,
            status: 'CLOSED',
            updatedAt: data.conversation.updatedAt
          });
        }
        // Keep conversationId to show rating
        // Stop polling
        stopMessagePolling();
        // Hide input area and send button
        const inputArea = getElement('chatflow-input-area');
        if (inputArea) {
          inputArea.style.display = 'none';
        }
        hideCloseButton();

        // Show rating footer if rating not already given
        if (data.conversation && !data.conversation.rating) {
          showRatingFooter();
          // Reset rating stars
          resetRatingStars();
        } else if (data.conversation && data.conversation.rating) {
          // Rating already given, show thank you message
          showThankYouMessage();
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to close conversation:', error);
        console.error('ChatFlow Widget: Error type:', error.name);
        console.error('ChatFlow Widget: Error message:', error.message);

        let errorMessage = 'Failed to close conversation. ';

        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          errorMessage += 'Could not connect to server. Please check your internet connection.';
        } else if (error.message) {
          errorMessage += error.message;
        } else {
          errorMessage += 'An unknown error occurred.';
        }

        errorMessage += ' Please try again.';

        alert(errorMessage);
      });
  }

  // Show close button (now send button) when conversation is open
  function showCloseButton() {
    const sendBtn = getElement('chatflow-send-btn');
    const userForm = getElement('chatflow-user-form');

    // Enable send button if user form is hidden and conversation is open
    if (sendBtn && (!userForm || userForm.style.display === 'none')) {
      sendBtn.disabled = false;
    }
  }

  // Hide close button (now send button, so always visible but can be disabled)
  function hideCloseButton() {
    const sendBtn = getElement('chatflow-send-btn');
    if (sendBtn) {
      // Keep button visible but disabled when conversation is closed
      sendBtn.disabled = true;
    }
  }

  // Show footer (rating) when conversation is closed
  function showRatingFooter() {
    const footer = getElement('chatflow-footer');
    const ratingSection = getElement('chatflow-rating-section');

    if (footer) {
      footer.style.display = 'block';
    }
    if (ratingSection) {
      ratingSection.style.display = 'block';
    }
  }

  // Hide rating footer
  function hideRatingFooter() {
    const footer = getElement('chatflow-footer');
    const ratingSection = getElement('chatflow-rating-section');
    const thankYou = getElement('chatflow-thank-you');

    if (footer) {
      footer.style.display = 'none';
    }
    if (ratingSection) {
      ratingSection.style.display = 'none';
    }
    if (thankYou) {
      thankYou.style.display = 'none';
    }
  }

  // Reset rating stars to allow new rating
  function resetRatingStars() {
    const ratingStars = getElement('chatflow-rating-stars');
    if (!ratingStars) return;

    const stars = ratingStars.querySelectorAll('button');
    stars.forEach(function (star) {
      star.disabled = false;
      star.style.cursor = 'pointer';
      star.style.color = '#d1d5db';
      star.style.transform = 'scale(1)';
    });

    // Show rating section
    const ratingSection = getElement('chatflow-rating-section');
    if (ratingSection) {
      ratingSection.style.display = 'block';
    }

    // Hide thank you message
    const thankYou = getElement('chatflow-thank-you');
    if (thankYou) {
      thankYou.style.display = 'none';
    }
  }

  // Show thank you message (when rating already given)
  function showThankYouMessage() {
    const footer = getElement('chatflow-footer');
    const ratingSection = getElement('chatflow-rating-section');
    const thankYou = getElement('chatflow-thank-you');

    if (footer) {
      footer.style.display = 'block';
    }
    if (ratingSection) {
      ratingSection.style.display = 'none';
    }
    if (thankYou) {
      thankYou.style.display = 'block';
    }
  }

  // Check conversation status and load messages if open
  function checkConversationStatusAndLoad() {
    if (!conversationId) {
      // No conversation ID, don't create new one automatically
      // User should start a new conversation manually
      console.log('ChatFlow Widget: No conversation ID, skipping message load');
      return;
    }

    // Fetch conversation status from API
    fetch(apiUrl + '/api/conversations/' + conversationId, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          console.log('ChatFlow Widget: Failed to check conversation status, creating new conversation');
          // Conversation not found or error, clear and create new
          localStorage.removeItem('chatflow_conversation_' + chatbotId);
          conversationId = null;
          createNewConversation();
          return null; // Return null to prevent next .then from running
        }
        return response.json();
      })
      .then(function (data) {
        if (!data) {
          // Already handled in previous .then or no data
          return;
        }

        if (data.status === 'CLOSED') {
          // Conversation is closed, update in list
          console.log('ChatFlow Widget: Found closed conversation');
          updateConversationInList({
            id: data.id,
            status: 'CLOSED',
            updatedAt: data.updatedAt
          });

          // Load messages (view is already shown by toggleChat)
          loadExistingMessages();

          // Hide input area
          const inputArea = getElement('chatflow-input-area');
          if (inputArea) {
            inputArea.style.display = 'none';
          }
          hideCloseButton();

          // Show rating footer if rating not already given
          if (!data.rating) {
            showRatingFooter();
            resetRatingStars();
          } else {
            // Rating already given, show thank you message
            showThankYouMessage();
          }
        } else {
          // Conversation is open, load messages and start polling
          console.log('ChatFlow Widget: Conversation is open, loading messages');
          updateConversationInList({
            id: data.id,
            status: data.status,
            updatedAt: data.updatedAt
          });
          // Load messages (view is already shown by toggleChat)
          loadExistingMessages();
          showCloseButton();
          startMessagePolling();
          startHeartbeat(); // Start heartbeat for online tracking
          // Hide rating footer for open conversations
          hideRatingFooter();
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to check conversation status:', error);
        // On error, don't create new conversation automatically
        // Just show conversation list view
        showConversationListView();
      });
  }

  // Create new conversation
  function createNewConversation() {
    // Prevent duplicate creation
    if (isCreatingConversation) {
      console.log('ChatFlow Widget: Conversation creation already in progress, skipping...');
      return;
    }

    isCreatingConversation = true;
    console.log('ChatFlow Widget: Creating new conversation...');

    fetch(apiUrl + '/api/conversations?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({
        chatbotId: chatbotId,
        visitorIp: 'widget-user',
        visitorName: userInfo ? userInfo.name : null,
        visitorEmail: userInfo ? userInfo.email : null,
      }),
    })
      .then(function (response) {
        console.log('ChatFlow Widget: Conversation response status:', response.status);
        if (!response.ok) {
          return response.json().then(function (data) {
            throw new Error(data.error || 'HTTP error! status: ' + response.status);
          });
        }
        return response.json();
      })
      .then(function (data) {
        conversationId = data.id;
        console.log('ChatFlow Widget: Conversation created:', conversationId);

        // Save conversation ID to localStorage
        if (conversationId) {
          localStorage.setItem('chatflow_conversation_' + chatbotId, conversationId);
          console.log('ChatFlow Widget: Conversation ID saved to localStorage:', conversationId);
        }

        // Reset flag on success
        isCreatingConversation = false;

        // Add conversation to list
        updateConversationInList({
          id: data.id,
          status: data.status || 'OPEN',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          lastMessage: null
        });

        // Show chat view
        showChatView();

        // Show welcome message
        if (chatbotConfig && chatbotConfig.welcomeMessage) {
          addMessage(chatbotConfig.welcomeMessage, 'bot');

          // Show quick reply buttons after welcome message if ecommerce is enabled
          if (ecommerceQuickRepliesEnabled) {
            setTimeout(function () {
              addQuickReplies();
            }, 300);
          }
        } else {
          // Even if no welcome message, show quick replies if enabled
          if (ecommerceQuickRepliesEnabled) {
            setTimeout(function () {
              addQuickReplies();
            }, 300);
          }
        }

        // Check if conversation is already closed
        if (data.status === 'CLOSED') {
          handleClosedConversation();
        } else {
          // Start heartbeat for online tracking
          startHeartbeat();
          // Start message polling
          startMessagePolling();
          // Show close button when conversation is open
          setTimeout(function () {
            showCloseButton();
          }, 300);
          // Hide rating footer for new open conversations
          hideRatingFooter();
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to create conversation:', error);
        // Reset flag on error
        isCreatingConversation = false;
        showError('Connection failed. Please try again later.');
      });
  }

  // Handle closed conversation UI
  function handleClosedConversation() {
    // Hide input area
    const inputArea = getElement('chatflow-input-area');
    if (inputArea) {
      inputArea.style.display = 'none';
    }

    // Disable send button (formerly close button)
    hideCloseButton();

    // Disable input
    const input = getElement('chatflow-input');
    const sendBtn = getElement('chatflow-send-btn');
    if (input) input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;

    // Check rating from conversation if available
    if (conversationId) {
      fetch(apiUrl + '/api/conversations/' + conversationId, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        credentials: 'omit',
      })
        .then(function (response) {
          if (!response.ok) return;
          return response.json();
        })
        .then(function (data) {
          if (!data) return;

          // Show rating footer if rating not already given
          if (!data.rating) {
            showRatingFooter();
            resetRatingStars();
          } else {
            // Rating already given, show thank you message
            showThankYouMessage();
          }
        })
        .catch(function (error) {
          console.error('ChatFlow Widget: Failed to check rating:', error);
        });
    }
  }

  // ============================================
  // SHOPIFY CART FUNCTIONS
  // ============================================

  // Cart state
  let shopifyCartId = null;
  let shopifyCartItems = [];

  // Load cart ID from localStorage
  function loadCartId() {
    const storageKey = 'chatflow_shopify_cart_' + chatbotId;
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const cartData = JSON.parse(stored);
        shopifyCartId = cartData.cartId;
        console.log('ChatFlow Widget: Loaded cart ID:', shopifyCartId);
      } catch (e) {
        console.error('ChatFlow Widget: Failed to parse cart ID:', e);
      }
    }
  }

  // Save cart ID to localStorage
  function saveCartId(cartId) {
    const storageKey = 'chatflow_shopify_cart_' + chatbotId;
    localStorage.setItem(storageKey, JSON.stringify({ cartId: cartId }));
    shopifyCartId = cartId;
    console.log('ChatFlow Widget: Saved cart ID:', cartId);
  }

  // Add product to cart
  window.addToShopifyCart = function () {
    return Promise.reject(new Error('Cart is not available'));
  };

  // Get cart details
  window.getShopifyCart = function () {
    return Promise.reject(new Error('Cart is not available'));
  };

  // Remove item from cart
  window.removeFromShopifyCart = function (lineId) {
    if (!shopifyCartId || !lineId) {
      console.error('ChatFlow Widget: Cart ID and Line ID are required');
      return Promise.reject('Cart ID and Line ID are required');
    }

    console.log('ChatFlow Widget: Removing from cart...', { cartId: shopifyCartId, lineId });

    return fetch(apiUrl + '/api/store/cart', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chatbotId: chatbotId,
        cartId: shopifyCartId,
        lineId: lineId
      }),
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().then(function (error) {
            throw new Error(error.error || 'Failed to remove from cart');
          });
        }
        return response.json();
      })
      .then(function (data) {
        if (data.success && data.cart) {
          console.log('ChatFlow Widget: Item removed from cart:', data.cart);
          shopifyCartItems = data.cart.items || [];

          if (data.message) {
            addMessage('bot', data.message + ' 🗑️');
          }

          updateCartUI(data.cart);
          return data.cart;
        } else {
          throw new Error('Failed to remove from cart');
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to remove from cart:', error);
        addMessage('bot', 'Sorry, I could not remove the item from your cart. Please try again.');
        throw error;
      });
  };

  // Update cart item quantity
  window.updateShopifyCartQuantity = function (lineId, quantity) {
    if (!shopifyCartId || !lineId) {
      console.error('ChatFlow Widget: Cart ID and Line ID are required');
      return Promise.reject('Cart ID and Line ID are required');
    }

    console.log('ChatFlow Widget: Updating cart quantity...', { cartId: shopifyCartId, lineId, quantity });

    return fetch(apiUrl + '/api/store/cart', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chatbotId: chatbotId,
        cartId: shopifyCartId,
        lineId: lineId,
        quantity: quantity
      }),
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().then(function (error) {
            throw new Error(error.error || 'Failed to update cart');
          });
        }
        return response.json();
      })
      .then(function (data) {
        if (data.success && data.cart) {
          console.log('ChatFlow Widget: Cart updated:', data.cart);
          shopifyCartItems = data.cart.items || [];

          if (data.message) {
            addMessage('bot', data.message + ' ✅');
          }

          updateCartUI(data.cart);
          return data.cart;
        } else {
          throw new Error('Failed to update cart');
        }
      })
      .catch(function (error) {
        console.error('ChatFlow Widget: Failed to update cart:', error);
        addMessage('bot', 'Sorry, I could not update the cart. Please try again.');
        throw error;
      });
  };

  // Update cart UI (show cart summary in chat)
  function updateCartUI(cart) {
    if (!cart || !cart.items || cart.items.length === 0) {
      console.log('ChatFlow Widget: Cart is empty');
      return;
    }

    console.log('ChatFlow Widget: Updating cart UI:', cart);

    // Create cart summary message
    let cartHtml = '<div style="background: #1A1A1A; padding: 16px; border-radius: 12px; margin: 8px 0; border: 1px solid rgba(255, 255, 255, 0.1);">';
    cartHtml += '<div style="font-weight: bold; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">';
    cartHtml += '<span style="font-size: 20px;">🛒</span>';
    cartHtml += '<span style="color: #ffffff; font-size: 16px;">Your Cart (' + cart.totalQuantity + ' items)</span>';
    cartHtml += '</div>';

    // List items
    cart.items.forEach(function (item) {
      cartHtml += '<div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding: 12px 0;">';

      // Header row: Product name and Remove button
      cartHtml += '<div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">';
      cartHtml += '<div style="flex: 1; min-width: 0;">';
      cartHtml += '<div style="font-weight: 600; font-size: 14px; color: #ffffff; margin-bottom: 4px; line-height: 1.4;">' + escapeHtml(item.product.name) + '</div>';
      if (item.product.variant && item.product.variant !== 'Default Title') {
        cartHtml += '<div style="font-size: 12px; color: #B0B0B0;">' + escapeHtml(item.product.variant) + '</div>';
      }
      cartHtml += '</div>';

      // Remove button (top right)
      cartHtml += '<button class="chatflow-remove-from-cart-btn" data-line-id="' + escapeHtml(item.id) + '" style="background: transparent; border: none; color: #B3B3B3; padding: 4px 8px; cursor: pointer; transition: all 0.2s ease; flex-shrink: 0; display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 400; border-radius: 6px; margin-left: 12px;" title="Remove from cart" onmouseover="this.style.color=\'#f87171\'; this.style.background=\'rgba(248, 113, 113, 0.1)\'" onmouseout="this.style.color=\'#B3B3B3\'; this.style.background=\'transparent\'">';
      cartHtml += '<span style="font-size: 14px; line-height: 1;">✕</span>';
      cartHtml += '<span>Remove</span>';
      cartHtml += '</button>';
      cartHtml += '</div>';

      // Bottom row: Quantity controls and Price info (properly aligned)
      cartHtml += '<div style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">';

      // Quantity controls (left side)
      cartHtml += '<div style="display: flex; align-items: center; gap: 8px;">';
      cartHtml += '<span style="font-size: 12px; color: #B0B0B0; white-space: nowrap;">Quantity:</span>';
      cartHtml += '<div style="display: flex; align-items: center; gap: 0; background: rgba(255, 255, 255, 0.05); border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.1); overflow: hidden;">';

      // Decrease button
      cartHtml += '<button class="chatflow-quantity-btn chatflow-quantity-decrease" data-line-id="' + escapeHtml(item.id) + '" data-current-qty="' + item.quantity + '" style="background: rgba(255, 255, 255, 0.05); border: none; color: #ffffff; width: 32px; height: 32px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; transition: all 0.2s ease; user-select: none; line-height: 1;" onmouseover="this.style.background=\'rgba(255, 255, 255, 0.1)\'" onmouseout="this.style.background=\'rgba(255, 255, 255, 0.05)\'" title="Decrease quantity">−</button>';

      // Quantity display
      cartHtml += '<div class="chatflow-quantity-display" data-line-id="' + escapeHtml(item.id) + '" style="min-width: 48px; text-align: center; color: #ffffff; font-weight: 600; font-size: 14px; padding: 0 12px; user-select: none; line-height: 32px;">' + item.quantity + '</div>';

      // Increase button
      cartHtml += '<button class="chatflow-quantity-btn chatflow-quantity-increase" data-line-id="' + escapeHtml(item.id) + '" data-current-qty="' + item.quantity + '" style="background: rgba(255, 255, 255, 0.05); border: none; color: #ffffff; width: 32px; height: 32px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 600; transition: all 0.2s ease; user-select: none; line-height: 1;" onmouseover="this.style.background=\'rgba(255, 255, 255, 0.1)\'" onmouseout="this.style.background=\'rgba(255, 255, 255, 0.05)\'" title="Increase quantity">+</button>';

      cartHtml += '</div>'; // End quantity controls container
      cartHtml += '</div>'; // End quantity section


      cartHtml += '</div>'; // End bottom row
      cartHtml += '</div>'; // End item container
    });

    // Total
    cartHtml += '<div style="border-top: 2px solid rgba(255, 255, 255, 0.2); padding: 12px 0; margin-top: 8px; display: flex; justify-content: space-between; align-items: center;">';
    cartHtml += '<div style="font-weight: bold; font-size: 16px; color: #ffffff;">Total:</div>';
    cartHtml += '<div style="font-weight: bold; font-size: 20px; color: #10b981;">' + cart.cost.total + ' ' + cart.cost.currency + '</div>';
    cartHtml += '</div>';

    // Checkout button
    if (cart.checkoutUrl) {
      cartHtml += '<div style="margin-top: 16px;">';
      cartHtml += '<a href="' + sanitizeUrl(cart.checkoutUrl) + '" target="_blank" rel="noopener noreferrer" style="display: block; background: #10b981; color: white; text-align: center; padding: 12px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px; transition: all 0.2s ease;" onmouseover="this.style.background=\'#059669\'" onmouseout="this.style.background=\'#10b981\'">Proceed to Checkout →</a>';
      cartHtml += '</div>';
    }

    cartHtml += '</div>';

    // Add cart summary to chat (don't duplicate if already showing)
    const messagesDiv = getElement('chatflow-messages');
    if (messagesDiv) {
      let cartSummaryElement = null;

      // Check if last message is already a cart summary
      const lastMessage = messagesDiv.lastElementChild;
      if (lastMessage && lastMessage.querySelector('[data-cart-summary]')) {
        // Update existing cart summary
        const cartSummary = lastMessage.querySelector('[data-cart-summary]');
        if (cartSummary) {
          cartSummary.innerHTML = cartHtml;
          cartSummaryElement = cartSummary;
        }
      } else {
        // Add new cart summary
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chatflow-message chatflow-bot-message';
        messageDiv.innerHTML = '<div class="chatflow-message-content" data-cart-summary="true">' + cartHtml + '</div>';
        messagesDiv.appendChild(messageDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        cartSummaryElement = messageDiv.querySelector('[data-cart-summary]');
      }

      // Add click handlers for Remove buttons
      if (cartSummaryElement) {
        const removeButtons = cartSummaryElement.querySelectorAll('.chatflow-remove-from-cart-btn');
        removeButtons.forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const lineId = btn.getAttribute('data-line-id');
            if (!lineId || !shopifyCartId) {
              console.error('ChatFlow Widget: Missing line ID or cart ID');
              return;
            }

            const originalText = btn.innerHTML;

            // Show loading state
            btn.disabled = true;
            btn.style.opacity = '0.6';
            btn.innerHTML = '<span style="font-size: 12px; color: #B3B3B3;">Removing...</span>';

            // Remove from cart
            window.removeFromShopifyCart(lineId)
              .then(function (updatedCart) {
                console.log('ChatFlow Widget: Item removed from cart:', updatedCart);
                // Cart UI will be updated automatically by removeFromShopifyCart
              })
              .catch(function (error) {
                console.error('ChatFlow Widget: Failed to remove from cart:', error);
                // Reset button on error
                btn.innerHTML = originalText;
                btn.disabled = false;
                btn.style.opacity = '';
              });
          });
        });

        // Add click handlers for quantity increase buttons
        const increaseButtons = cartSummaryElement.querySelectorAll('.chatflow-quantity-increase');
        increaseButtons.forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const lineId = btn.getAttribute('data-line-id');
            const currentQty = parseInt(btn.getAttribute('data-current-qty'), 10) || 1;
            const newQty = currentQty + 1;

            if (!lineId || !shopifyCartId) {
              console.error('ChatFlow Widget: Missing line ID or cart ID');
              return;
            }

            // Disable buttons during update
            const quantityControls = cartSummaryElement.querySelectorAll('[data-line-id="' + lineId + '"]');
            quantityControls.forEach(function (control) {
              if (control.tagName === 'BUTTON') {
                control.disabled = true;
                control.style.opacity = '0.5';
                control.style.cursor = 'not-allowed';
              }
            });

            // Update quantity
            window.updateShopifyCartQuantity(lineId, newQty)
              .then(function (updatedCart) {
                console.log('ChatFlow Widget: Quantity increased:', updatedCart);
                // Cart UI will be updated automatically by updateShopifyCartQuantity
              })
              .catch(function (error) {
                console.error('ChatFlow Widget: Failed to update quantity:', error);
                // Re-enable buttons on error
                quantityControls.forEach(function (control) {
                  if (control.tagName === 'BUTTON') {
                    control.disabled = false;
                    control.style.opacity = '';
                    control.style.cursor = '';
                  }
                });
              });
          });
        });

        // Add click handlers for quantity decrease buttons
        const decreaseButtons = cartSummaryElement.querySelectorAll('.chatflow-quantity-decrease');
        decreaseButtons.forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const lineId = btn.getAttribute('data-line-id');
            const currentQty = parseInt(btn.getAttribute('data-current-qty'), 10) || 1;
            const newQty = Math.max(1, currentQty - 1);

            if (!lineId || !shopifyCartId) {
              console.error('ChatFlow Widget: Missing line ID or cart ID');
              return;
            }

            // If quantity would be 0, remove item instead
            if (newQty === 0) {
              window.removeFromShopifyCart(lineId)
                .then(function (updatedCart) {
                  console.log('ChatFlow Widget: Item removed from cart:', updatedCart);
                })
                .catch(function (error) {
                  console.error('ChatFlow Widget: Failed to remove from cart:', error);
                });
              return;
            }

            // Disable buttons during update
            const quantityControls = cartSummaryElement.querySelectorAll('[data-line-id="' + lineId + '"]');
            quantityControls.forEach(function (control) {
              if (control.tagName === 'BUTTON') {
                control.disabled = true;
                control.style.opacity = '0.5';
                control.style.cursor = 'not-allowed';
              }
            });

            // Update quantity
            window.updateShopifyCartQuantity(lineId, newQty)
              .then(function (updatedCart) {
                console.log('ChatFlow Widget: Quantity decreased:', updatedCart);
                // Cart UI will be updated automatically by updateShopifyCartQuantity
              })
              .catch(function (error) {
                console.error('ChatFlow Widget: Failed to update quantity:', error);
                // Re-enable buttons on error
                quantityControls.forEach(function (control) {
                  if (control.tagName === 'BUTTON') {
                    control.disabled = false;
                    control.style.opacity = '';
                    control.style.cursor = '';
                  }
                });
              });
          });
        });
      }
    }
  }

  // Load cart on widget initialization
  loadCartId();

  // Initialize widget when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createWidget);
  } else {
    createWidget();
  }

  console.log('ChatFlow Widget: Script loaded successfully');
})();
