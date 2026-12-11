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

  // ---------------------------------------------------------------------------
  // Debug logging
  //
  // The sync paths used to log every payload on every poll tick, which is both
  // a performance cost and a privacy leak on customer-hosted pages. Opt in with
  // ?ics-debug=1, localStorage.ics_debug=1 or <script data-debug="1">.
  // ---------------------------------------------------------------------------
  var DEBUG = (function () {
    try {
      return urlParams.get('ics-debug') === '1' ||
        localStorage.getItem('ics_debug') === '1' ||
        (currentScript && currentScript.getAttribute('data-debug') === '1');
    } catch (e) {
      // Blocked storage access (sandboxed iframe) must not stop the widget booting
      return urlParams.get('ics-debug') === '1';
    }
  })();

  function log() {
    if (!DEBUG) return;
    console.log.apply(console, ['ICS Widget:'].concat(Array.prototype.slice.call(arguments)));
  }

  // Failures stay on the console even without debug mode
  function logErr() {
    console.error.apply(console, ['ICS Widget:'].concat(Array.prototype.slice.call(arguments)));
  }

  if (!chatbotId) {
    logErr('ICS Widget: Chatbot ID is required. Use data-chatbot-id attribute or ?id= query parameter');
    return;
  }

  // Preview iframe is display-only — never boot a live chatbot there
  if (typeof window !== 'undefined' && window.location.pathname.indexOf('/widget-preview') === 0) {
    return;
  }

  log('ICS Widget: Initializing...', { chatbotId, apiUrl });

  let isOpen = false;
  let panelCloseTimer = null;
  let conversationId = null;
  let chatbotConfig = null;
  let userInfo = null; // Store user information
  let showingForm = false;
  let selectedFile = null; // Store selected file
  let emojiPickerOpen = false;
  let menuOpen = false;
  let conversations = []; // Array to store multiple conversations
  let currentView = 'list'; // 'list' or 'chat'
  let browserId = null; // Unique browser session ID
  let conversationState = null; // { id, status, rating } from the newest transcript response
  let recognition = null; // Speech recognition instance
  let isRecording = false; // Recording state
  let pendingMessage = null; // Store message while user fills form
  let pendingFile = null; // Store file while user fills form

  // ---------------------------------------------------------------------------
  // Message sync engine
  //
  // The store is the single source of truth for the transcript and the DOM is
  // only a render target. Every bubble in the message list is a store row keyed
  // by its message id, so dedupe is a map lookup instead of scraping ids out of
  // the DOM — which is what let the same message be painted twice whenever two
  // code paths (initial load, poll tick, optimistic send, AI reply) raced.
  // ---------------------------------------------------------------------------
  const store = {
    byId: Object.create(null),      // message id -> message row
    order: [],                      // ids, oldest first
    pending: Object.create(null),   // fingerprint -> local ids awaiting their server id
    rendered: 0,                    // rows currently painted into the container
    clientSeq: 0,
    cursor: null,                   // server timestamp of the newest transcript row applied
    generation: 0,                  // bumped on conversation switch; stale responses are dropped
    batch: false,                   // true while a transcript is built off-DOM
    conversationId: null,           // which conversation the painted transcript belongs to
    activeStreamId: null            // local id of the reply currently streaming
  };

  function messageFingerprint(sender, content) {
    return String(sender || '') + '|' + String(content || '').replace(/\s+/g, ' ').trim();
  }

  function senderClass(sender) {
    if (sender === 'USER') return 'user';
    if (sender === 'AGENT') return 'agent';
    return 'bot';
  }

  function newLocalId() {
    return 'local_' + (++store.clientSeq);
  }

  function fullFileUrl(msg) {
    if (!msg.fileUrl) return null;
    return msg.fileUrl.indexOf('http') === 0 ? msg.fileUrl : apiUrl + msg.fileUrl;
  }

  // Paint one store row. Always passes the row id, so every node is addressable.
  function renderMessageRow(msg, target) {
    const sender = senderClass(msg.sender);
    let node;
    if (sender === 'bot' && ((msg.products && msg.products.length) || (msg.orders && msg.orders.length))) {
      node = addMessageWithStructuredData(
        msg.content || '', sender, fullFileUrl(msg), msg.fileName || null, msg.fileType || null,
        msg.id, msg.products || [], msg.orders || [], msg.createdAt, target
      );
    } else {
      node = addMessage(
        msg.content || '', sender, fullFileUrl(msg), msg.fileName || null, msg.fileType || null,
        msg.id, msg.createdAt, target
      );
    }
    if (sender === 'bot' && msg.sources) attachSourcesToNode(node, msg.sources);
    return node;
  }

  // "From: Shipping policy" under an answer, so a visitor (and the owner) can see
  // where it came from. Links only to http(s) pages; titles are set as text.
  function attachSourcesToNode(node, sources) {
    if (!node || !Array.isArray(sources) || !sources.length) return;
    if (node.querySelector && node.querySelector('.ics-sources')) return;
    const line = document.createElement('div');
    line.className = 'ics-sources';
    const label = document.createElement('span');
    label.textContent = 'From: ';
    line.appendChild(label);
    sources.slice(0, 2).forEach(function (source, index) {
      if (!source || !source.title) return;
      if (index > 0) line.appendChild(document.createTextNode(' · '));
      const url = typeof source.url === 'string' && /^https?:\/\//i.test(source.url) ? source.url : null;
      const item = document.createElement(url ? 'a' : 'span');
      item.textContent = String(source.title).slice(0, 120);
      if (url) {
        item.href = url;
        item.target = '_blank';
        item.rel = 'noopener noreferrer';
      }
      line.appendChild(item);
    });
    const body = (node.querySelector && node.querySelector('.ics-message-body')) || node;
    body.appendChild(line);
  }

  function attachSources(messageId, sources) {
    if (!messageId) return;
    attachSourcesToNode(messageNode(messageId), sources);
  }

  function messagesEl() {
    return getElement('ics-messages');
  }

  function messageNode(id) {
    const container = messagesEl();
    if (!container || !id) return null;
    const escaped = (window.CSS && window.CSS.escape) ? window.CSS.escape(id) : id;
    return container.querySelector('[data-message-id="' + escaped + '"]');
  }

  function scrollToBottom(container, force) {
    if (!container) return;
    // Don't yank down a visitor who scrolled up to read history
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 160;
    if (force || nearBottom) container.scrollTop = container.scrollHeight;
  }

  function resetMessageStore(conversation) {
    store.byId = Object.create(null);
    store.order = [];
    store.pending = Object.create(null);
    store.rendered = 0;
    store.cursor = null;
    store.generation += 1;
    store.conversationId = conversation || null;
    store.activeStreamId = null;
  }

  // Drop the painted transcript and the state behind it. Called whenever the
  // widget switches conversations, so a response in flight for the previous
  // conversation can never land in this one.
  function clearTranscript(conversation) {
    resetMessageStore(conversation);
    const container = messagesEl();
    if (container) container.innerHTML = '';
  }

  // Insert or update a row. Returns 'added' | 'adopted' | 'updated' | 'ignored'.
  function applyMessage(msg) {
    if (!msg || !msg.id) return 'ignored';

    if (store.byId[msg.id]) {
      store.byId[msg.id] = Object.assign({}, store.byId[msg.id], msg);
      if (store.activeStreamId === msg.id) store.activeStreamId = null;
      return 'updated';
    }

    // A streamed reply is painted before its server id exists. The poll and the
    // POST can both deliver that id; fold them into the bubble already on screen.
    if (msg.sender === 'BOT' && store.activeStreamId && store.byId[store.activeStreamId] && store.byId[store.activeStreamId].local) {
      const localId = store.activeStreamId;
      const localRow = store.byId[localId];
      delete store.byId[localId];
      store.byId[msg.id] = Object.assign({}, localRow, msg, { local: false });
      const index = store.order.indexOf(localId);
      if (index >= 0) store.order[index] = msg.id;
      else store.order.push(msg.id);
      const node = messageNode(localId);
      if (node) node.setAttribute('data-message-id', msg.id);
      forgetPending(localId);
      if (store.streamState && store.streamState.id === localId) store.streamState.id = msg.id;
      store.activeStreamId = null;
      return 'adopted';
    }

    // Adopt the local bubble the server is echoing back: the row the visitor
    // already sees keeps its place and simply gains its real id. The queue is
    // FIFO, so repeated identical sends reconcile in the order they were made.
    const queue = store.pending[messageFingerprint(msg.sender, msg.content)];
    const localId = queue && queue.length ? queue.shift() : null;
    if (localId && store.byId[localId]) {
      if (!queue.length) delete store.pending[messageFingerprint(msg.sender, msg.content)];
      delete store.byId[localId];
      store.byId[msg.id] = msg;
      const index = store.order.indexOf(localId);
      if (index >= 0) store.order[index] = msg.id;
      else store.order.push(msg.id);
      const node = messageNode(localId);
      if (node) node.setAttribute('data-message-id', msg.id);
      return 'adopted';
    }

    store.byId[msg.id] = msg;
    store.order.push(msg.id);

    // Server rows can arrive slightly out of order (agent reply racing the AI
    // reply); keep the transcript chronological.
    const previous = store.order.length > 1
      ? store.byId[store.order[store.order.length - 2]]
      : null;
    if (previous && msg.createdAt && previous.createdAt &&
      new Date(msg.createdAt) < new Date(previous.createdAt)) {
      store.order.sort(function (a, b) {
        return new Date(store.byId[a].createdAt || 0) - new Date(store.byId[b].createdAt || 0);
      });
    }

    return 'added';
  }

  function forgetPending(localId) {
    Object.keys(store.pending).forEach(function (key) {
      store.pending[key] = store.pending[key].filter(function (id) { return id !== localId; });
      if (!store.pending[key].length) delete store.pending[key];
    });
  }

  function removeLocalRow(localId) {
    const node = messageNode(localId);
    if (node && node.parentNode) node.parentNode.removeChild(node);
    delete store.byId[localId];
    store.order = store.order.filter(function (id) { return id !== localId; });
    forgetPending(localId);
    store.rendered = store.order.length;
  }

  // Register a row in the store. Local rows announce their fingerprint so a
  // later server echo is adopted into this row instead of appended next to it.
  function registerRow(row) {
    // Idempotent: the same message can reach the store from more than one path
    // (AI response, poll tick, save echo). A known id is merged, never re-added.
    if (store.byId[row.id]) {
      store.byId[row.id] = Object.assign({}, store.byId[row.id], row);
      return store.byId[row.id];
    }
    store.byId[row.id] = row;
    store.order.push(row.id);
    if (row.local) {
      const key = messageFingerprint(row.sender, row.content);
      if (!store.pending[key]) store.pending[key] = [];
      store.pending[key].push(row.id);
    }
    return row;
  }

  // Append a row to the live transcript.
  function appendRow(msg, forceScroll) {
    const container = messagesEl();
    if (!container) return null;
    // Last line of defence: one DOM node per message id.
    const existing = messageNode(msg.id);
    if (existing) return existing;
    const node = renderMessageRow(msg, container);
    store.rendered = store.order.length;
    scrollToBottom(container, forceScroll);
    return node;
  }

  // Paint a whole transcript in one DOM write. The old incremental renderer
  // yielded between messages, which is where the duplicate renders came from.
  function renderTranscript(rows) {
    const container = messagesEl();
    if (!container) return;

    store.batch = true;
    const fragment = document.createDocumentFragment();
    try {
      container.innerHTML = '';
      rows.forEach(function (msg) { renderMessageRow(msg, fragment); });
    } finally {
      store.batch = false;
    }
    container.appendChild(fragment);
    store.rendered = rows.length;
    container.scrollTop = container.scrollHeight;
  }

  // A bubble that exists only in the browser (welcome text, system notices,
  // failure messages). Registered like any other row so a server-side echo of
  // the same text is adopted instead of appended as a second copy.
  function addLocalMessage(content, sender, extra) {
    const row = Object.assign({
      id: newLocalId(),
      local: true,
      sender: sender,
      content: content || '',
      createdAt: new Date().toISOString()
    }, extra || {});

    registerRow(row);
    appendRow(row, true);
    return row.id;
  }

  function isConversationClosed(conv) {
    const status = (conv || conversationState || {}).status;
    return status === 'CLOSED' || status === 'RESOLVED';
  }

  // Escape for both text and quoted-attribute contexts
  function escapeHtml(text) {
    if (text === null || text === undefined || text === '') return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Returns an http(s) URL safe to embed in an HTML attribute, including inline
  // onclick JS strings ('&' and quotes are encoded so entity decoding can't break out).
  function sanitizeUrl(url) {
    if (!url) return '#';
    let parsed;
    try {
      parsed = new URL(String(url).trim(), window.location.href);
    } catch (e) {
      return '#';
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '#';
    return parsed.href
      .replace(/'/g, '%27')
      .replace(/"/g, '%22')
      .replace(/</g, '%3C')
      .replace(/>/g, '%3E')
      .replace(/&/g, '&amp;');
  }

  // Decode HTML entities (for rich text in knowledge / product cards)
  function decodeHtmlEntities(text) {
    if (!text) return '';
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  // Same renderer as lib/bot-markdown.ts. Keep the two in step; tests/bot-markdown.test.ts compares them.
  function parseMarkdown(text) {
    if (!text) return '';
    var named = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    function decodeEntities(value) {
      return String(value).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, function (entity, body) {
        if (body.charAt(0) === '#') {
          var code = body.charAt(1) === 'x' || body.charAt(1) === 'X'
            ? parseInt(body.slice(2), 16)
            : parseInt(body.slice(1), 10);
          if (!isFinite(code) || code < 0 || code > 0x10ffff) return entity;
          return String.fromCodePoint(code);
        }
        var mapped = named[body.toLowerCase()];
        return mapped === undefined ? entity : mapped;
      });
    }
    function escapeHtmlText(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
    function safeHref(url) {
      var raw = decodeEntities(url).trim();
      if (raw.indexOf('/') === 0 && raw.indexOf('//') !== 0) {
        return raw.replace(/'/g, '%27').replace(/"/g, '%22').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/&/g, '&amp;');
      }
      try {
        var parsed = new URL(raw);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
        return parsed.href.replace(/'/g, '%27').replace(/"/g, '%22').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/&/g, '&amp;');
      } catch (e) {
        return null;
      }
    }
    function applyInline(value) {
      var links = [];
      var inline = value.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_match, label, url) {
        var href = safeHref(url);
        if (!href) return label;
        links.push({ label: label, href: href });
        return '\u0000' + (links.length - 1) + '\u0000';
      });
      inline = inline.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      inline = inline.replace(/__([^_]+)__/g, '<strong>$1</strong>');
      inline = inline.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      inline = inline.replace(/_([^_]+)_/g, '<em>$1</em>');
      return inline.replace(/\u0000(\d+)\u0000/g, function (_match, index) {
        var link = links[Number(index)];
        return '<a href="' + link.href + '" target="_blank" rel="noopener noreferrer">' + link.label + '</a>';
      });
    }
    function bulletItem(line) {
      var match = line.match(/^ {0,3}[-*+•]\s+(.+)$/);
      return match ? match[1] : null;
    }
    function numberedItem(line) {
      var match = line.match(/^ {0,3}\d+[.)]\s+(.+)$/);
      return match ? match[1] : null;
    }
    var source = escapeHtmlText(decodeEntities(text).replace(/\u0000/g, '')).replace(/\r\n?/g, '\n');
    var lines = source.split('\n');
    var html = [];
    var index = 0;
    while (index < lines.length) {
      if (lines[index] === '') {
        index += 1;
        continue;
      }
      var bullet = bulletItem(lines[index]);
      var numbered = numberedItem(lines[index]);
      if (bullet !== null || numbered !== null) {
        var ordered = numbered !== null;
        var items = [];
        while (index < lines.length) {
          var item = ordered ? numberedItem(lines[index]) : bulletItem(lines[index]);
          if (item === null) break;
          items.push('<li>' + applyInline(item) + '</li>');
          index += 1;
        }
        html.push(ordered ? '<ol>' + items.join('') + '</ol>' : '<ul>' + items.join('') + '</ul>');
        continue;
      }
      var paragraph = [];
      while (index < lines.length && lines[index] !== '' && bulletItem(lines[index]) === null && numberedItem(lines[index]) === null) {
        paragraph.push(applyInline(lines[index]));
        index += 1;
      }
      html.push('<p>' + paragraph.join('<br>') + '</p>');
    }
    return html.join('');
  }

  // Generate or get browser session ID
  function getBrowserId() {
    let id = localStorage.getItem('ics_browser_id');
    if (!id) {
      // Generate unique ID for this browser
      id = 'browser_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('ics_browser_id', id);
    }
    return id;
  }

  browserId = getBrowserId();

  // Load conversations list from localStorage (browser-specific)
  function loadConversationsList() {
    const storageKey = 'ics_conversations_' + browserId + '_' + chatbotId;
    const stored = localStorage.getItem(storageKey);
    log('ICS Widget: Loading conversations from storage key:', storageKey);
    log('ICS Widget: Stored data:', stored);
    if (stored) {
      try {
        conversations = JSON.parse(stored);
        log('ICS Widget: Loaded conversations:', conversations);
        // Set most recent conversation (open or closed) to resume from last session
        if (conversations.length > 0) {
          // First try to find an open conversation
          const activeConv = conversations.find(c => c.status !== 'CLOSED');
          if (activeConv) {
            conversationId = activeConv.id;
            log('ICS Widget: Set active conversation:', conversationId);
          } else {
            // If no open conversation, use the most recent one (first in array)
            conversationId = conversations[0].id;
            log('ICS Widget: Set most recent conversation:', conversationId);
          }
        }
      } catch (e) {
        logErr('ICS Widget: Failed to parse conversations:', e);
        conversations = [];
      }
    } else {
      log('ICS Widget: No stored conversations found');
    }
  }

  // Save conversations list to localStorage (browser-specific)
  function saveConversationsList() {
    const storageKey = 'ics_conversations_' + browserId + '_' + chatbotId;
    const data = JSON.stringify(conversations);
    localStorage.setItem(storageKey, data);
    log('ICS Widget: Saved conversations to storage:', storageKey, conversations);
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
  const storedConversationId = localStorage.getItem('ics_conversation_' + chatbotId);
  if (storedConversationId && !conversationId) {
    conversationId = storedConversationId;
    log('ICS Widget: Loaded conversationId from localStorage:', conversationId);
  }

  function visitorHeaders(opts) {
    var headers = {};
    if (!opts || opts.json !== false) {
      headers['Content-Type'] = 'application/json';
    }
    var token = conversationId
      ? localStorage.getItem('ics_visitor_token_' + chatbotId + '_' + conversationId)
      : null;
    if (token) headers['X-Visitor-Token'] = token;
    return headers;
  }

  function rememberVisitorToken(convId, token) {
    if (convId && token) {
      localStorage.setItem('ics_visitor_token_' + chatbotId + '_' + convId, token);
    }
  }

  // Forget a conversation the server has rejected. The list entry has to go
  // too, otherwise the visitor can click it again and reload a dead id.
  function clearVisitorConversation(convId) {
    if (convId) {
      localStorage.removeItem('ics_visitor_token_' + chatbotId + '_' + convId);
      removeConversationFromList(convId);
    }
    localStorage.removeItem('ics_conversation_' + chatbotId);
    if (conversationId === convId) {
      conversationId = null;
      conversationState = null;
      clearTranscript();
    }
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
    if (getElement('ics-widget-host')) {
      console.warn('ICS Widget: Widget already exists');
      return;
    }

    const host = document.createElement('div');
    host.id = 'ics-widget-host';
    document.body.appendChild(host);

    shadowRoot = host.attachShadow({ mode: 'open' });

    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'ics-widget';
    widgetContainer.innerHTML = `
      <style>
  :host {
    all: initial;
    display: block;
    position: fixed;
    z-index: 999999;
    bottom: 0;
    right: 0;
    line-height: normal;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  #ics-widget {
    /* ICS design tokens — mirrors the marketing site scale (tailwind --radius: 8px):
       12px panels · 8px controls · 6px bubbles & chips · pill for status. Nothing else. */
    --ics-accent: #436CF4;
    --ics-accent-rgb: 67 108 244;
    --ics-accent-hover: #2D4FD6;
    --ics-accent-press: #23409F;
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

    --ics-star: #FACC15;
    --ics-success: #059669;
    --ics-success-bg: #ECFDF5;
    --ics-success-line: #A7F3D0;
    --ics-danger: #DC2626;
    --ics-danger-bg: #FEF2F2;
    --ics-danger-line: #FECACA;

    --ics-r-panel: 12px;
    --ics-r-md: 8px;
    --ics-r-sm: 6px;
    --ics-r-pill: 999px;

    --ics-shadow-window: 0 10px 28px -4px rgba(0, 0, 0, 0.12), 0 3px 8px -1px rgba(0, 0, 0, 0.06);
    --ics-shadow-pop: 0 8px 24px -6px rgba(15, 23, 42, 0.16), 0 3px 8px -2px rgba(15, 23, 42, 0.08);
    --ics-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
    --ics-ease: cubic-bezier(0.16, 1, 0.3, 1);
    --ics-font: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    --ics-msg-size: 13.5px;

    /* Config-driven: chatbot.primaryColor feeds --ics-accent, which feeds all of these */
    --ics-window-bg: var(--ics-surface);
    --ics-msg-text: var(--ics-ink-2);
    --ics-bubble-bot-bg: rgb(var(--ics-accent-rgb) / 0.08);
    --ics-bubble-bot-line: rgb(var(--ics-accent-rgb) / 0.16);
    --ics-thread-bg: #F8FAFC;
    --ics-r-bubble: 16px;
    --ics-r-bubble-tail: 5px;
    --ics-bubble-user-bg: var(--ics-accent);
    --ics-bubble-user-text: #FFFFFF;
    --ics-header-bg: var(--ics-navy);
    --ics-header-text: #FFFFFF;
    --ics-input-bg: var(--ics-surface);
    --ics-input-border: var(--ics-line);
    --ics-input-text: var(--ics-ink);

    font-family: var(--ics-font);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    color: var(--ics-ink);
    z-index: 999999;
    position: fixed;
    inset: 0;
    pointer-events: none;
  }
  #ics-widget button, #ics-widget input, #ics-widget textarea {
    font-family: inherit;
  }

  /* —— Launcher ——
   * A 60px rounded square ("squircle") in the brand colour with a chat-bubble icon and an
   * online dot. Hover only changes colour and ripples the three dots once; the button itself
   * never moves (a moving target flickers under the cursor). One gentle pop-in on load.
   */
  #ics-button {
    pointer-events: auto;
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 60px;
    height: 60px;
    padding: 0;
    border: 1.5px solid transparent;
    border-radius: 20px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
    background: var(--ics-accent);
    color: #ffffff;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.22),
      0 10px 24px -6px rgb(var(--ics-accent-rgb) / 0.45),
      0 3px 8px -2px rgba(15, 23, 42, 0.16);
    transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.16s ease, opacity 0.24s ease;
    animation: icsLauncherIn 0.5s cubic-bezier(0.34, 1.4, 0.64, 1) 0.35s backwards;
    -webkit-tap-highlight-color: transparent;
  }
  @keyframes icsLauncherIn {
    from { opacity: 0; transform: scale(0.6); }
    to { opacity: 1; transform: scale(1); }
  }
  #ics-button.ics-button-outline {
    background: var(--ics-surface);
    color: var(--ics-accent);
    border-color: var(--ics-accent);
    box-shadow: 0 8px 20px -8px rgba(15, 23, 42, 0.25);
  }
  #ics-button.hidden {
    opacity: 0;
    transform: scale(0.9);
    pointer-events: none;
    animation: none;
    transition: opacity 0.12s linear, transform 0.12s linear;
  }
  #ics-button:hover:not(.hidden) {
    background: var(--ics-accent-hover);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.22),
      0 14px 30px -8px rgb(var(--ics-accent-rgb) / 0.55),
      0 4px 10px -2px rgba(15, 23, 42, 0.18);
  }
  #ics-button.ics-button-outline:hover:not(.hidden) {
    background: var(--ics-accent-tint);
  }
  #ics-button:active:not(.hidden) {
    transform: scale(0.95);
  }
  #ics-button:focus-visible {
    outline: 3px solid rgb(var(--ics-accent-rgb) / 0.45);
    outline-offset: 3px;
  }
  #ics-button svg {
    width: 30px;
    height: 30px;
    overflow: visible;
  }
  #ics-button .ics-launcher-bubble {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linejoin: round;
  }
  #ics-button .ics-launcher-dot {
    fill: currentColor;
    transform-box: fill-box;
    transform-origin: center;
  }
  #ics-button:hover:not(.hidden) .ics-launcher-dot {
    animation: icsLauncherDot 0.6s ease-in-out 1;
  }
  #ics-button:hover:not(.hidden) .ics-launcher-dot:nth-child(3) { animation-delay: 0.08s; }
  #ics-button:hover:not(.hidden) .ics-launcher-dot:nth-child(4) { animation-delay: 0.16s; }
  @keyframes icsLauncherDot {
    0%, 100% { transform: translateY(0); }
    40% { transform: translateY(-1.6px); }
  }
  /* Online indicator */
  #ics-button .ics-launcher-status {
    position: absolute;
    top: -3px;
    right: -3px;
    width: 14px;
    height: 14px;
    border-radius: 999px;
    background: #22C55E;
    border: 2.5px solid #FFFFFF;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
  }

  /* —— Window —— */
  #ics-chat-window {
    pointer-events: auto;
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: min(440px, calc(100vw - 32px));
    height: min(760px, calc(100dvh - 32px));
    max-width: calc(100vw - 32px);
    max-height: calc(100dvh - 32px);
    background: var(--ics-window-bg);
    border-radius: var(--ics-r-panel);
    border: 1px solid var(--ics-line);
    box-shadow: var(--ics-shadow-window);
    display: none;
    flex-direction: column;
    overflow: hidden;
    z-index: 999998;
    transform-origin: var(--ics-origin, bottom right);
  }
  #ics-chat-window.open,
  #ics-chat-window.closing {
    display: flex;
  }
  #ics-chat-window.open {
    animation: icsPanelIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  #ics-chat-window.closing {
    pointer-events: none;
    animation: icsPanelOut 0.32s cubic-bezier(0.4, 0, 1, 1) both;
  }
  #ics-chat-window.open > * {
    animation: icsUnfoldContent 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  #ics-chat-window.closing > * {
    animation: icsFoldContent 0.32s ease both;
  }
  @keyframes icsPanelIn {
    from { transform: scale(0.127, 0.074); border-radius: 200px; }
    to { transform: scale(1, 1); border-radius: var(--ics-r-panel); }
  }
  @keyframes icsPanelOut {
    from { transform: scale(1, 1); border-radius: var(--ics-r-panel); }
    to { transform: scale(0.127, 0.074); border-radius: 200px; }
  }
  @keyframes icsUnfoldContent {
    from { opacity: 0; }
    45% { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes icsFoldContent {
    to { opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    #ics-button,
    #ics-button svg,
    #ics-button .ics-launcher-dot {
      transition: none;
      animation: none !important;
    }
    #ics-chat-window.open,
    #ics-chat-window.closing {
      animation: none;
    }
    #ics-chat-window.closing {
      opacity: 0;
    }
  }

  /* —— Header —— */
  #ics-header {
    position: relative;
    z-index: 4;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    min-height: 62px;
    background: var(--ics-header-bg);
    color: var(--ics-header-text);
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
  #ics-back-btn {
    display: none;
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    padding: 0;
    border: none;
    border-radius: var(--ics-r-sm);
    background: transparent;
    color: #ffffff;
    cursor: pointer;
    align-items: center;
    justify-content: center;
    transition: background 0.15s var(--ics-ease);
  }
  #ics-back-btn:hover { background: rgba(255, 255, 255, 0.14); }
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
  #ics-header-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
    position: relative;
  }
  #ics-close, #ics-minimize, #ics-menu-btn {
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
    transition: background 0.15s var(--ics-ease);
    line-height: 1;
  }
  #ics-close:hover, #ics-minimize:hover, #ics-menu-btn:hover {
    background: rgba(255, 255, 255, 0.14);
  }
  #ics-menu-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    min-width: 224px;
    max-width: min(280px, calc(100vw - 24px));
    background: var(--ics-surface);
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    box-shadow: var(--ics-shadow-pop);
    padding: 4px;
    display: none;
    z-index: 6;
    overflow: hidden;
    transform-origin: top right;
    pointer-events: auto;
  }
  #ics-menu-dropdown.open {
    display: block;
  }
  .ics-menu-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    color: var(--ics-ink-2);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border: none;
    background: none;
    width: 100%;
    text-align: left;
    font-family: inherit;
    border-radius: var(--ics-r-sm);
    transition: background 0.12s var(--ics-ease), color 0.12s var(--ics-ease);
  }
  .ics-menu-item:hover { background: var(--ics-subtle); color: var(--ics-ink); }
  .ics-menu-item.danger { color: var(--ics-danger); }
  .ics-menu-item.danger:hover { background: var(--ics-danger-bg); color: var(--ics-danger); }
  .ics-menu-item svg { width: 16px; height: 16px; flex-shrink: 0; stroke-width: 1.75; }

  /* —— Conversation list —— */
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
  #ics-start-new-chat .ics-new-title {
    font-weight: 600;
    font-size: 13px;
    color: var(--ics-ink);
    margin-bottom: 2px;
  }
  #ics-start-new-chat .ics-new-sub {
    font-size: 12px;
    color: var(--ics-muted);
  }
  .ics-conv-item {
    padding: 12px 14px;
    background: var(--ics-surface);
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    margin-bottom: 8px;
    cursor: pointer;
    box-shadow: var(--ics-shadow-sm);
    transition: border-color 0.15s var(--ics-ease), box-shadow 0.15s var(--ics-ease);
  }
  .ics-conv-item:hover {
    border-color: var(--ics-accent);
    box-shadow: 0 0 0 3px var(--ics-accent-soft);
  }
  .ics-conv-item-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 4px;
  }
  .ics-conv-item-title { font-weight: 600; font-size: 13px; color: var(--ics-ink); }
  .ics-conv-item-date { font-size: 11px; color: var(--ics-faint); flex-shrink: 0; }
  .ics-conv-item-preview {
    font-size: 12px;
    color: var(--ics-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ics-conv-item-status { font-size: 11px; font-weight: 500; margin-top: 6px; }
  .ics-conv-item-status.active { color: var(--ics-success); }
  .ics-conv-item-status.closed { color: var(--ics-danger); }
  #ics-no-conversations {
    text-align: center;
    padding: 28px 12px;
    color: var(--ics-faint);
    font-size: 13px;
  }

  /* —— Messages (ICS bubbles) —— */
  #ics-messages {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 16px 14px 12px;
    background: var(--ics-thread-bg);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
    scroll-behavior: smooth;
  }
  #ics-messages::-webkit-scrollbar,
  #ics-conversations-list::-webkit-scrollbar { width: 8px; }
  #ics-messages::-webkit-scrollbar-thumb,
  #ics-conversations-list::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: var(--ics-r-pill); border: 2px solid transparent; background-clip: content-box; }
  #ics-messages::-webkit-scrollbar-track,
  #ics-conversations-list::-webkit-scrollbar-track { background: transparent; }
  /*
   * Chat bubbles (mirrors the dashboard inbox):
   *  - visitor on the right in the brand colour, no avatar;
   *  - AI on the left in a soft brand tint, human agents in a white bordered bubble;
   *  - consecutive messages group: tighter inner corners, one "name · time" line and
   *    one avatar at the bottom of the group.
   */
  .ics-message {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    min-width: 0;
  }
  .ics-message.user { flex-direction: row-reverse; }
  .ics-message-compact { margin-top: -10px; }
  .ics-message-avatar {
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    margin-bottom: 20px;
    border-radius: var(--ics-r-pill);
    background: var(--ics-accent);
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.01em;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    user-select: none;
  }
  .ics-message.agent .ics-message-avatar { background: var(--ics-navy); }
  .ics-message.user .ics-message-avatar { display: none; }
  /* Only the last bubble of a group shows the avatar and meta line. */
  .ics-message-has-next .ics-message-avatar { visibility: hidden; }
  .ics-message-has-next .ics-message-meta { display: none; }
  .ics-message-body {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    max-width: 80%;
  }
  .ics-message.user .ics-message-body { align-items: flex-end; max-width: 82%; }
  .ics-message-with-cards .ics-message-body { max-width: 100%; }
  .ics-message-meta {
    display: flex;
    align-items: baseline;
    gap: 5px;
    margin-top: 4px;
    padding: 0 4px;
  }
  .ics-message-author {
    font-size: 11px;
    font-weight: 600;
    color: var(--ics-muted);
  }
  .ics-message-author::after {
    content: "·";
    margin-left: 5px;
    font-weight: 400;
    color: var(--ics-faint);
  }
  .ics-message.user .ics-message-author { display: none; }
  .ics-ai-tag {
    font-size: 10px;
    font-weight: 600;
    line-height: 1;
    padding: 2px 5px;
    border-radius: 4px;
    border: 1px solid var(--ics-line);
    color: var(--ics-muted);
    margin-right: 6px;
  }
  #ics-human-bar {
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--ics-muted);
  }
  #ics-human-bar.ics-show { display: flex; }
  #ics-human-btn {
    flex-shrink: 0;
    font: inherit;
    font-weight: 600;
    color: var(--ics-text, #111827);
    background: transparent;
    border: 1px solid var(--ics-line);
    border-radius: 999px;
    padding: 5px 12px;
    cursor: pointer;
  }
  #ics-human-btn:hover { background: var(--ics-input-bg); }
  #ics-human-btn:disabled { opacity: 0.6; cursor: default; }
  .ics-message-time {
    font-size: 11px;
    color: var(--ics-faint);
    font-variant-numeric: tabular-nums;
  }
  .ics-message-content {
    display: block;
    max-width: 100%;
    padding: 9px 13px;
    font-size: var(--ics-msg-size);
    line-height: 1.55;
    letter-spacing: -0.005em;
    word-wrap: break-word;
    overflow-wrap: break-word;
    background: var(--ics-bubble-bot-bg);
    color: var(--ics-msg-text);
    border: 1px solid var(--ics-bubble-bot-line);
    border-radius: var(--ics-r-bubble);
    border-bottom-left-radius: var(--ics-r-bubble-tail);
  }
  .ics-message.agent .ics-message-content {
    background: #FFFFFF;
    border-color: var(--ics-line);
    box-shadow: var(--ics-shadow-sm);
  }
  .ics-message.user .ics-message-content {
    background: var(--ics-bubble-user-bg);
    color: var(--ics-bubble-user-text);
    border-color: transparent;
    border-radius: var(--ics-r-bubble);
    border-bottom-right-radius: var(--ics-r-bubble-tail);
  }
  /* Grouped bubbles: soften the corners that face the neighbouring bubble. */
  .ics-message-has-next .ics-message-content { border-bottom-left-radius: 6px; }
  .ics-message-compact .ics-message-content { border-top-left-radius: 6px; }
  .ics-message.user.ics-message-has-next .ics-message-content { border-bottom-left-radius: var(--ics-r-bubble); border-bottom-right-radius: 6px; }
  .ics-message.user.ics-message-compact .ics-message-content { border-top-left-radius: var(--ics-r-bubble); border-top-right-radius: 6px; }
  .ics-message-content.ics-message-cards {
    background: transparent;
    border: none;
    box-shadow: none;
    padding: 0;
    max-width: 100%;
    color: var(--ics-msg-text);
  }
  .ics-message-content a {
    color: var(--ics-accent);
    text-decoration: underline;
    text-underline-offset: 2px;
    font-weight: 500;
  }
  .ics-message.user .ics-message-content a { color: inherit; }
  .ics-message-content strong { font-weight: 600; }
  .ics-message-content em { font-style: italic; }
  .ics-message-content p { margin: 0; padding: 0; }
  .ics-message-content p + p { margin-top: 8px; }
  .ics-message-content ul,
  .ics-message-content ol { margin: 6px 0; padding: 0 0 0 1.25em; }
  .ics-message-content ul { list-style: disc outside; }
  .ics-message-content ol { list-style: decimal outside; }
  .ics-message-content li { display: list-item; margin: 0; padding: 0; }
  .ics-message-content li + li { margin-top: 3px; }
  .ics-message-content :is(ul, ol):first-child { margin-top: 0; }
  .ics-message-content :is(ul, ol):last-child { margin-bottom: 0; }
  .ics-message-image {
    max-width: 100%;
    border-radius: var(--ics-r-md);
    margin-top: 8px;
    cursor: pointer;
    display: block;
    border: 1px solid var(--ics-line);
  }
  .ics-message-file {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    background: var(--ics-subtle);
    border-radius: var(--ics-r-sm);
    margin-top: 8px;
    border: 1px solid var(--ics-line);
    font-size: 13px;
  }

  /* —— Typing —— */
  .ics-typing {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    align-self: flex-start;
  }
  .ics-typing .ics-message-avatar { margin-bottom: 0; }
  .ics-typing .ics-message-body { max-width: none; }
  .ics-typing .ics-message-meta { display: none; }
  .ics-typing-dots {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 12px 14px;
    background: var(--ics-bubble-bot-bg);
    border: 1px solid var(--ics-bubble-bot-line);
    border-radius: var(--ics-r-bubble);
    border-bottom-left-radius: var(--ics-r-bubble-tail);
  }
  .ics-typing-dot {
    width: 5px;
    height: 5px;
    background: var(--ics-accent);
    border-radius: var(--ics-r-pill);
    animation: icsTyping 1.2s ease-in-out infinite;
  }
  .ics-typing-dot:nth-child(1) { animation-delay: 0s; }
  .ics-typing-dot:nth-child(2) { animation-delay: 0.15s; }
  .ics-typing-dot:nth-child(3) { animation-delay: 0.3s; }
  @keyframes icsTyping {
    0%, 80%, 100% { opacity: 0.35; transform: translateY(0); }
    40% { opacity: 1; transform: translateY(-2px); }
  }
  .ics-error {
    margin: 4px 0 8px;
    padding: 10px 12px;
    background: var(--ics-danger-bg);
    border: 1px solid var(--ics-danger-line);
    color: #991B1B;
    font-size: 13px;
    border-radius: var(--ics-r-sm);
  }

  /* —— Answer sources —— */
  .ics-sources {
    margin: 6px 0 0;
    font-size: 11px;
    line-height: 1.4;
    color: var(--ics-muted, #6b7280);
  }
  .ics-sources a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* —— Quick replies —— */
  .ics-quick-replies,
  .ics-reply-options {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 8px 0 0;
  }
  .ics-quick-reply,
  .ics-quick-reply-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-pill);
    background: var(--ics-surface);
    color: var(--ics-ink-2);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s var(--ics-ease), border-color 0.15s var(--ics-ease), color 0.15s var(--ics-ease);
  }
  .ics-quick-reply:hover,
  .ics-quick-reply-btn:hover {
    background: var(--ics-accent-tint);
    border-color: var(--ics-accent);
    color: var(--ics-accent);
  }

  /* —— Composer —— */
  #ics-input-area {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    padding: 12px;
    background: var(--ics-window-bg);
    border-top: 1px solid var(--ics-line);
  }
  #ics-input-container {
    width: 100%;
    background: var(--ics-input-bg);
    border: 1px solid var(--ics-input-border);
    border-radius: var(--ics-r-md);
    padding: 8px 8px 8px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    transition: border-color 0.15s var(--ics-ease), box-shadow 0.15s var(--ics-ease);
  }
  #ics-input-container:focus-within {
    border-color: var(--ics-accent);
    box-shadow: 0 0 0 3px var(--ics-accent-soft);
  }
  #ics-input {
    width: 100%;
    padding: 2px 0;
    border: none;
    background: transparent;
    font-size: var(--ics-msg-size);
    outline: none;
    resize: none;
    line-height: 1.45;
    min-height: 22px;
    max-height: 96px;
    color: var(--ics-input-text);
  }
  #ics-input::placeholder { color: var(--ics-faint); }
  #ics-input-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  #ics-input-tools { display: flex; align-items: center; gap: 0; }
  #ics-emoji-btn, #ics-file-btn, #ics-mic-btn {
    width: 30px;
    height: 30px;
    padding: 0;
    background: transparent;
    border: none;
    cursor: pointer;
    border-radius: var(--ics-r-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ics-muted);
    transition: background 0.15s var(--ics-ease), color 0.15s var(--ics-ease);
  }
  #ics-emoji-btn:hover, #ics-file-btn:hover, #ics-mic-btn:hover {
    background: var(--ics-line-soft);
    color: var(--ics-ink);
  }
  #ics-mic-btn.recording {
    background: var(--ics-danger-bg);
    color: var(--ics-danger);
  }
  #ics-send-btn {
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: var(--ics-r-sm);
    color: #ffffff;
    cursor: pointer;
    background: var(--ics-accent);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s var(--ics-ease);
  }
  #ics-send-btn:hover:not(:disabled) { background: var(--ics-accent-hover); }
  #ics-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  #ics-emoji-picker {
    position: absolute;
    bottom: 78px;
    left: 12px;
    max-width: 288px;
    padding: 8px;
    background: var(--ics-surface);
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    box-shadow: var(--ics-shadow-pop);
    z-index: 1000;
  }
  .ics-emoji-grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 2px;
    max-height: 180px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #D1D5DB var(--ics-surface);
  }
  .ics-emoji-grid::-webkit-scrollbar { width: 8px; }
  .ics-emoji-grid::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: var(--ics-r-pill); }
  #ics-emoji-picker button {
    background: transparent;
    border: none;
    font-size: 18px;
    cursor: pointer;
    padding: 6px;
    border-radius: var(--ics-r-sm);
    line-height: 1;
  }
  #ics-emoji-picker button:hover { background: var(--ics-line-soft); }

  /* —— Form —— */
  #ics-user-form {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 24px 22px;
    background: var(--ics-window-bg);
  }
  .ics-form-intro { margin-bottom: 22px; }
  .ics-form-intro h4 {
    margin: 0 0 6px 0;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.022em;
    color: var(--ics-ink);
  }
  .ics-form-intro p {
    margin: 0;
    font-size: 13px;
    color: var(--ics-muted);
    line-height: 1.5;
  }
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
    border: 1px solid var(--ics-input-border);
    border-radius: var(--ics-r-md);
    font-size: 14px;
    outline: none;
    background: var(--ics-input-bg);
    color: var(--ics-input-text);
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
    margin-top: 8px;
    background: var(--ics-accent);
    color: #ffffff;
    border: none;
    border-radius: var(--ics-r-md);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.005em;
    cursor: pointer;
    transition: background 0.15s var(--ics-ease);
  }
  #ics-form-submit:hover { background: var(--ics-accent-hover); }
  #ics-form-submit:active { background: var(--ics-accent-press); }
  .ics-form-privacy {
    margin-top: 14px;
    font-size: 12px;
    color: var(--ics-faint);
    text-align: center;
    line-height: 1.45;
  }

  /* —— Rating —— */
  /* —— End prompt (asked when leaving a conversation the visitor took part in) —— */
  #ics-end-prompt {
    position: absolute;
    inset: 0;
    z-index: 40;
    display: none;
    align-items: flex-end;
    background: rgba(15, 23, 42, 0.38);
    border-radius: inherit;
    overflow: hidden;
  }
  #ics-end-prompt.open { display: flex; }
  .ics-end-sheet {
    width: 100%;
    background: #FFFFFF;
    border-radius: 16px 16px 0 0;
    padding: 20px 18px 16px;
    box-shadow: 0 -8px 24px -8px rgba(15, 23, 42, 0.2);
    animation: icsSheetUp 0.22s var(--ics-ease);
  }
  @keyframes icsSheetUp {
    from { transform: translateY(16px); opacity: 0; }
    to { transform: none; opacity: 1; }
  }
  .ics-end-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--ics-ink); }
  .ics-end-text { margin: 6px 0 16px; font-size: 13px; line-height: 1.5; color: var(--ics-muted); }
  .ics-end-actions { display: flex; flex-direction: column; gap: 8px; }
  .ics-end-btn {
    height: 40px;
    border-radius: 10px;
    border: 1px solid transparent;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .ics-end-btn.primary { background: var(--ics-danger); color: #FFFFFF; }
  .ics-end-btn.primary:hover { background: #B91C1C; }
  .ics-end-btn.primary:disabled { opacity: 0.6; cursor: default; }
  .ics-end-btn.secondary { background: #FFFFFF; border-color: var(--ics-line); color: var(--ics-ink); }
  .ics-end-btn.secondary:hover { background: var(--ics-subtle); }
  .ics-end-btn.link { height: 32px; background: transparent; color: var(--ics-muted); font-weight: 500; }
  .ics-end-btn.link:hover { color: var(--ics-ink); }
  .ics-end-btn:focus-visible { outline: 2px solid var(--ics-accent); outline-offset: 2px; }

  /* —— Ended conversation bar —— */
  #ics-ended-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--ics-line);
  }
  .ics-ended-text {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ics-ink-2);
  }
  .ics-ended-text svg { width: 15px; height: 15px; flex-shrink: 0; color: var(--ics-muted); }
  #ics-continue-btn {
    flex-shrink: 0;
    height: 32px;
    padding: 0 12px;
    border: none;
    border-radius: var(--ics-r-pill);
    background: var(--ics-accent);
    color: #FFFFFF;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  #ics-continue-btn:hover { background: var(--ics-accent-hover); }
  #ics-continue-btn:disabled { opacity: 0.6; cursor: default; }

  #ics-footer {
    display: none;
    padding: 12px 14px;
    background: var(--ics-subtle);
    border-top: 1px solid var(--ics-line);
    flex-shrink: 0;
  }
  #ics-rating-section { margin-bottom: 8px; }
  .ics-rating-label {
    margin: 0 0 8px 0;
    font-size: 12px;
    font-weight: 500;
    color: var(--ics-muted);
    text-align: center;
  }
  #ics-rating-stars {
    display: flex;
    justify-content: center;
    gap: 2px;
    margin-bottom: 8px;
  }
  .ics-star-btn {
    background: none;
    border: none;
    padding: 2px;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    color: var(--ics-line);
    transition: color 0.15s var(--ics-ease), transform 0.15s var(--ics-ease);
  }
  .ics-star-btn:hover:not(:disabled) { transform: scale(1.08); }
  .ics-star-btn.is-on { color: var(--ics-star); }
  .ics-star-btn:disabled { cursor: not-allowed; }
  #ics-thank-you {
    text-align: center;
    padding: 10px;
    background: var(--ics-success-bg);
    border: 1px solid var(--ics-success-line);
    border-radius: var(--ics-r-sm);
    font-size: 13px;
    color: var(--ics-success);
    font-weight: 500;
  }

  /* —— File preview —— */
  #ics-file-preview {
    display: none;
    padding: 8px 12px;
    background: var(--ics-subtle);
    border-top: 1px solid var(--ics-line);
  }
  .ics-file-preview-row { display: flex; align-items: center; gap: 8px; }
  #ics-file-info { flex: 1; min-width: 0; font-size: 13px; color: var(--ics-ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #ics-file-remove {
    background: transparent;
    border: none;
    color: var(--ics-danger);
    cursor: pointer;
    padding: 0;
    width: 24px;
    height: 24px;
    flex-shrink: 0;
    border-radius: var(--ics-r-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s var(--ics-ease);
  }
  #ics-file-remove:hover { background: var(--ics-danger-bg); }

  /* —— Product / order cards —— */
  .ics-product-card {
    margin-top: 10px;
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    overflow: hidden;
    background: var(--ics-surface);
    box-shadow: var(--ics-shadow-sm);
    max-width: 380px;
  }
  .ics-product-image-wrapper {
    width: 100%;
    aspect-ratio: 4/5;
    overflow: hidden;
    background: var(--ics-subtle);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ics-product-image { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ics-product-info { padding: 14px; background: var(--ics-surface); }
  .ics-product-category {
    font-size: 11px;
    color: var(--ics-muted);
    text-transform: lowercase;
    letter-spacing: 0.02em;
    margin: 0 0 10px 0;
  }
  .ics-product-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
  .ics-product-actions { display: flex; flex-direction: column; gap: 10px; }
  .ics-product-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ics-ink);
    margin: 0 0 6px 0;
    line-height: 1.4;
    letter-spacing: -0.012em;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ics-product-description {
    font-size: 13px;
    color: var(--ics-muted);
    margin: 0 0 12px 0;
    line-height: 1.45;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ics-product-details {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  .ics-product-price { font-size: 17px; font-weight: 700; color: var(--ics-ink); letter-spacing: -0.02em; }
  .ics-product-stock {
    font-size: 11px;
    padding: 4px 8px;
    border-radius: var(--ics-r-sm);
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .ics-product-stock.in-stock { background: var(--ics-success-bg); color: #065F46; border: 1px solid var(--ics-success-line); }
  .ics-product-stock.out-of-stock { background: var(--ics-danger-bg); color: #991B1B; border: 1px solid var(--ics-danger-line); }
  .ics-product-button {
    width: 100%;
    padding: 10px 14px;
    background: var(--ics-accent);
    color: #ffffff;
    border: none;
    border-radius: var(--ics-r-md);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: background 0.15s var(--ics-ease);
  }
  .ics-product-button:hover { background: var(--ics-accent-hover); }
  .ics-products-container { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
  .ics-order-card {
    margin-top: 12px;
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    overflow: hidden;
    background: var(--ics-surface);
    box-shadow: var(--ics-shadow-sm);
    max-width: 480px;
  }
  .ics-order-header {
    padding: 12px 14px;
    color: #ffffff;
    background: var(--ics-navy);
  }
  .ics-order-number { font-size: 14px; font-weight: 700; margin-bottom: 2px; letter-spacing: -0.018em; }
  .ics-order-status { font-size: 11px; opacity: 0.72; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
  .ics-order-body { padding: 14px; background: var(--ics-surface); }
  .ics-order-info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid var(--ics-line-soft);
  }
  .ics-order-info-row:last-of-type { border-bottom: none; }
  .ics-order-info-label { font-size: 12px; color: var(--ics-muted); font-weight: 500; }
  .ics-order-info-value { font-size: 13px; color: var(--ics-ink); font-weight: 600; text-align: right; }
  .ics-order-total { color: var(--ics-success); font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
  .ics-order-items { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--ics-line); }
  .ics-order-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 10px;
    border: 1px solid var(--ics-line);
    background: var(--ics-surface);
    border-radius: var(--ics-r-sm);
    margin-bottom: 8px;
  }
  .ics-order-item:last-child { margin-bottom: 0; }
  .ics-order-item-image {
    width: 56px;
    height: 56px;
    object-fit: cover;
    border-radius: var(--ics-r-sm);
    background: var(--ics-line-soft);
    border: 1px solid var(--ics-line);
  }
  .ics-order-item-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: var(--ics-accent);
    color: #ffffff;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 5px;
    border-radius: var(--ics-r-sm);
    border: 1px solid var(--ics-surface);
  }
  .ics-order-item-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .ics-order-item-name { font-size: 13px; font-weight: 600; color: var(--ics-ink); line-height: 1.35; }
  .ics-order-item-description { font-size: 12px; color: var(--ics-muted); line-height: 1.45; }
  .ics-order-item-details { display: flex; flex-direction: column; gap: 4px; }
  .ics-order-item-detail-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .ics-order-item-detail-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 6px;
    background: var(--ics-subtle);
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-sm);
    font-size: 11px;
  }
  .ics-order-item-detail-label { font-weight: 500; color: var(--ics-muted); }
  .ics-order-item-detail-value { font-weight: 600; color: var(--ics-ink); }
  .ics-order-item-price { font-size: 14px; font-weight: 700; color: var(--ics-ink); white-space: nowrap; }
  .ics-order-tracking {
    margin-top: 12px;
    padding: 10px 12px;
    background: var(--ics-success-bg);
    border-radius: var(--ics-r-sm);
    border: 1px solid var(--ics-success-line);
  }
  .ics-ecommerce-card {
    border: 1px solid var(--ics-line);
    border-radius: var(--ics-r-md);
    overflow: hidden;
    background: var(--ics-surface);
    box-shadow: var(--ics-shadow-sm);
    margin-top: 10px;
  }
  .ics-ecommerce-card-header {
    padding: 10px 12px;
    background: var(--ics-navy);
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
  }
  .ics-ecommerce-card-body { padding: 12px; background: var(--ics-surface); }
  .ics-ecommerce-card-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid var(--ics-line-soft);
  }
  .ics-ecommerce-card-item:last-child { border-bottom: none; }
  .ics-ecommerce-card-item-image {
    width: 40px;
    height: 40px;
    object-fit: cover;
    border-radius: var(--ics-r-sm);
    background: var(--ics-line-soft);
    border: 1px solid var(--ics-line);
  }
  .ics-ecommerce-card-item-info { flex: 1; min-width: 0; }
  .ics-ecommerce-card-item-name { font-size: 13px; font-weight: 600; color: var(--ics-ink); }
  .ics-ecommerce-card-item-meta { font-size: 12px; color: var(--ics-muted); }
  .ics-ecommerce-card-item-price { font-size: 13px; font-weight: 700; color: var(--ics-ink); }

  @media (max-width: 720px) {
    #ics-chat-window {
      top: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100dvh !important;
      max-width: 100% !important;
      max-height: 100dvh !important;
      border-radius: 0 !important;
      border: none !important;
    }
    #ics-header {
      padding-top: calc(12px + env(safe-area-inset-top));
      padding-left: calc(14px + env(safe-area-inset-left));
      padding-right: calc(14px + env(safe-area-inset-right));
    }
    #ics-close, #ics-minimize, #ics-menu-btn {
      width: 40px;
      height: 40px;
    }
    #ics-messages,
    #ics-conversations-list {
      padding-left: calc(14px + env(safe-area-inset-left));
      padding-right: calc(14px + env(safe-area-inset-right));
    }
    #ics-input-area {
      padding-bottom: calc(12px + env(safe-area-inset-bottom));
      padding-left: calc(12px + env(safe-area-inset-left));
      padding-right: calc(12px + env(safe-area-inset-right));
    }
    #ics-input { font-size: 16px; }
    #ics-user-form {
      padding-bottom: calc(24px + env(safe-area-inset-bottom));
      padding-left: calc(22px + env(safe-area-inset-left));
      padding-right: calc(22px + env(safe-area-inset-right));
    }
    #ics-menu-dropdown {
      max-width: calc(100vw - 24px);
    }
  }
      </style>
      
      <button id="ics-button" type="button" aria-label="Open chat" aria-expanded="false" aria-controls="ics-chat-window">
        <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
          <path class="ics-launcher-bubble" d="M6.5 4.5h15a3.5 3.5 0 0 1 3.5 3.5v9a3.5 3.5 0 0 1-3.5 3.5H12.4l-5.2 3.9c-.5.37-1.2.02-1.2-.6V20.5h.5A3.5 3.5 0 0 1 3 17V8a3.5 3.5 0 0 1 3.5-3.5Z"/>
          <circle class="ics-launcher-dot" cx="9.5" cy="12.5" r="1.45"/>
          <circle class="ics-launcher-dot" cx="14" cy="12.5" r="1.45"/>
          <circle class="ics-launcher-dot" cx="18.5" cy="12.5" r="1.45"/>
        </svg>
        <span class="ics-launcher-status" aria-hidden="true"></span>
      </button>
      
      <div id="ics-chat-window" role="dialog" aria-label="Chat" aria-hidden="true">
        <div id="ics-end-prompt" role="alertdialog" aria-modal="true" aria-labelledby="ics-end-title" aria-describedby="ics-end-text">
          <div class="ics-end-sheet">
            <p class="ics-end-title" id="ics-end-title">End this conversation?</p>
            <p class="ics-end-text" id="ics-end-text">We'll mark it as ended. You can pick it up again any time from Recent.</p>
            <div class="ics-end-actions">
              <button type="button" class="ics-end-btn primary" id="ics-end-confirm">End conversation</button>
              <button type="button" class="ics-end-btn secondary" id="ics-end-keep">Keep it open</button>
              <button type="button" class="ics-end-btn link" id="ics-end-cancel">Cancel</button>
            </div>
          </div>
        </div>
        <div id="ics-header">
          <div id="ics-header-content">
            <button id="ics-back-btn" aria-label="Back to conversations" title="Back to conversations">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <div id="ics-avatar">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <div id="ics-header-text">
              <h3 id="ics-title">Support Team</h3>
              <p id="ics-status">Online</p>
            </div>
          </div>
          <div id="ics-header-actions">
            <button id="ics-menu-btn" type="button" aria-label="Menu" aria-haspopup="menu" aria-expanded="false" aria-controls="ics-menu-dropdown" title="Menu">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="5" r="1" fill="currentColor" stroke="none"></circle>
                <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"></circle>
                <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"></circle>
              </svg>
            </button>
            <button id="ics-minimize" aria-label="Minimize chat" style="display: none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
            <button id="ics-close" aria-label="Close chat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
            
            <!-- Dropdown Menu -->
            <div id="ics-menu-dropdown">
              <button class="ics-menu-item" id="ics-menu-change-name" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
                <span>Change Name</span>
              </button>
              <button class="ics-menu-item" id="ics-menu-submit-ticket" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15 5v2"></path>
                  <path d="M15 11v2"></path>
                  <path d="M15 17v2"></path>
                  <path d="M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z"></path>
                </svg>
                <span>Submit Ticket</span>
              </button>
            </div>
          </div>
        </div>
        
        <!-- Conversation List View -->
        <div id="ics-conversations-list" style="display: none;">
          <div style="margin-bottom: 20px;">
            <h4 class="ics-list-label">New conversation</h4>
            <button id="ics-start-new-chat" type="button">
              <div>
                <div class="ics-new-title">Start a conversation</div>
                <div class="ics-new-sub">Send a message to our team</div>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </div>
          <div>
            <h4 class="ics-list-label">Recent</h4>
            <div id="ics-recent-conversations"></div>
            <div id="ics-no-conversations">No conversations yet</div>
          </div>
        </div>
        
        <div id="ics-messages" style="display: none;"></div>
        
        <!-- User Info Form (shown first time) -->
        <div id="ics-user-form" style="display: none;">
          <div class="ics-form-intro">
            <h4>Before we start</h4>
            <p>A few details so we can help you faster.</p>
          </div>
          <form id="ics-form">
            <div class="ics-field">
              <label for="ics-form-name">
                Name <span class="ics-req">*</span>
              </label>
              <input type="text" id="ics-form-name" required placeholder="Your name" />
            </div>
            <div class="ics-field">
              <label for="ics-form-email">
                Email <span class="ics-req">*</span>
              </label>
              <input type="email" id="ics-form-email" required placeholder="you@company.com" />
            </div>
            <div class="ics-field">
              <label for="ics-form-subject">
                Subject <span class="ics-opt">optional</span>
              </label>
              <input type="text" id="ics-form-subject" placeholder="What do you need help with?" />
            </div>
            <button type="submit" id="ics-form-submit">Continue</button>
          </form>
          <p class="ics-form-privacy">Your information stays private and is never shared.</p>
        </div>
        
        <!-- Conversation Footer (Rating) - Only shown when conversation is closed -->
        <div id="ics-footer" style="display: none;">
          <div id="ics-ended-bar">
            <p class="ics-ended-text">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg>
              This conversation has ended.
            </p>
            <button type="button" id="ics-continue-btn">Continue conversation</button>
          </div>
          <div id="ics-rating-section">
            <p class="ics-rating-label">Rate this conversation</p>
            <div id="ics-rating-stars"></div>
          </div>
          <div id="ics-thank-you" style="display: none;">
            <p style="margin: 0;">Thank you for the feedback.</p>
          </div>
        </div>
        
        <div id="ics-input-area" style="display: none;">
          <div id="ics-human-bar" role="region" aria-label="Talk to a person">
            <span id="ics-human-note">You're chatting with an AI assistant.</span>
            <button id="ics-human-btn" type="button">Talk to a person</button>
          </div>
          <div id="ics-input-container">
            <textarea id="ics-input" placeholder="Write a message" rows="1"></textarea>
            <div id="ics-input-footer">
              <div id="ics-input-tools">
                <button id="ics-emoji-btn" type="button" aria-label="Add emoji" title="Add emoji">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                    <line x1="9" y1="9" x2="9.01" y2="9"></line>
                    <line x1="15" y1="9" x2="15.01" y2="9"></line>
                  </svg>
                </button>
                <button id="ics-file-btn" type="button" aria-label="Attach file" title="Attach file">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                  </svg>
                </button>
                <button id="ics-mic-btn" type="button" aria-label="Voice input" title="Voice input">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                  </svg>
                </button>
              </div>
              <button id="ics-send-btn" type="button" title="Send message">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
          <input type="file" id="ics-file-input" accept="image/*,.pdf,.doc,.docx,.txt" style="display: none;" />
        </div>
        
        <!-- Emoji Picker -->
        <div id="ics-emoji-picker" style="display: none;">
          <div class="ics-emoji-grid"></div>
        </div>
        <div id="ics-file-preview" style="display: none;">
          <div class="ics-file-preview-row">
            <div id="ics-file-info"></div>
            <button id="ics-file-remove" aria-label="Remove attachment">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;

    shadowRoot.appendChild(widgetContainer);
    initializeWidget();
  }

  // Initialize widget functionality
  function initializeWidget() {
    const button = getElement('ics-button');
    const chatWindow = getElement('ics-chat-window');
    const closeBtn = getElement('ics-close');
    const input = getElement('ics-input');
    const sendBtn = getElement('ics-send-btn');
    const userForm = getElement('ics-form');
    const emojiBtn = getElement('ics-emoji-btn');
    const fileBtn = getElement('ics-file-btn');
    const micBtn = getElement('ics-mic-btn');
    const fileInput = getElement('ics-file-input');
    const fileRemoveBtn = getElement('ics-file-remove');
    const menuBtn = getElement('ics-menu-btn');
    const menuDropdown = getElement('ics-menu-dropdown');
    const menuChangeName = getElement('ics-menu-change-name');
    const startNewChatBtn = getElement('ics-start-new-chat');
    const backBtn = getElement('ics-back-btn');

    // Setup conversation list view
    if (startNewChatBtn) {
      startNewChatBtn.addEventListener('click', function () {
        startNewConversation();
      });
    }

    // Setup back button
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        askToEndThen(function () {
          showConversationListView();
          hideBackButton();
        });
      });
    }

    if (!button || !chatWindow || !closeBtn || !input || !sendBtn) {
      logErr('ICS Widget: Required elements not found');
      return;
    }

    setupEndPrompt();

    // Load chatbot config
    loadChatbotConfig();

    // Warm the transcript of a conversation this browser already has, so
    // opening it paints instantly instead of starting its first request. A
    // conversation is never created here: that would burn the chatbot owner's
    // monthly conversation limit on visitors who never open the panel.
    if (conversationId && store.conversationId !== conversationId) {
      clearTranscript(conversationId);
      fetchTranscript();
    }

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

    // Menu item clicks — each closes the menu first, then runs its action
    if (menuChangeName) {
      menuChangeName.addEventListener('click', function () {
        closeMenu();
        if (confirm('Are you sure you want to change your information? This will start a new conversation.')) {
          resetUserInfo();
        }
      });
    }

    const menuSubmitTicket = getElement('ics-menu-submit-ticket');
    if (menuSubmitTicket) {
      menuSubmitTicket.addEventListener('click', function () {
        closeMenu();
        let ticketUrl = `${apiUrl.split('/api')[0] || window.location.origin}/submit-ticket?chatbot=${chatbotId}`;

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


    // Clicks inside the shadow root retarget to the host once they reach
    // the page, so the menu has to be matched on the composed path.
    document.addEventListener('click', function (e) {
      if (!menuOpen) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const dropdown = getElement('ics-menu-dropdown');
      const btn = getElement('ics-menu-btn');
      if (path.indexOf(dropdown) !== -1 || path.indexOf(btn) !== -1) return;
      closeMenu();
    });

    // Escape dismisses the topmost layer: the end prompt, the menu, then the chat panel.
    // Closing the panel here does not ask to end the conversation; that prompt is for the close button.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      const prompt = getElement('ics-end-prompt');
      if (prompt && prompt.classList.contains('open')) return;
      if (menuOpen) {
        closeMenu();
        return;
      }
      if (emojiPickerOpen) {
        closeEmojiPicker();
        return;
      }
      if (isOpen) {
        e.preventDefault();
        togglePanel();
      }
    });

    // Event listeners
    button.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    const humanBtn = getElement('ics-human-btn');
    if (humanBtn) humanBtn.addEventListener('click', requestPerson);
    sendBtn.addEventListener('click', function () {
      // Don't send if button is disabled (conversation closed)
      if (this.disabled) {
        log('ICS Widget: Send button is disabled, message blocked');
        return;
      }

      // Check if conversation is closed
      if (conversationId) {
        const currentConversation = conversations.find(c => c.id === conversationId);
        if (currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED')) {
          log('ICS Widget: Conversation is closed, message blocked');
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
      const emojiPicker = getElement('ics-emoji-picker');
      const emojiButton = getElement('ics-emoji-btn');

      if (emojiPickerOpen && emojiPicker && emojiButton) {
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        if (path.indexOf(emojiPicker) === -1 && path.indexOf(emojiButton) === -1) {
          closeEmojiPicker();
        }
      }
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();

        // Don't send if input is disabled (conversation closed)
        if (this.disabled) {
          log('ICS Widget: Input is disabled, message blocked');
          return;
        }

        // Check if conversation is closed
        if (conversationId) {
          const currentConversation = conversations.find(c => c.id === conversationId);
          if (currentConversation && (currentConversation.status === 'CLOSED' || currentConversation.status === 'RESOLVED')) {
            log('ICS Widget: Conversation is closed, message blocked');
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
    const storedUserInfo = localStorage.getItem('ics_user_info_' + chatbotId);
    if (storedUserInfo) {
      try {
        userInfo = JSON.parse(storedUserInfo);
        log('ICS Widget: Loaded user info from localStorage:', userInfo);
      } catch (e) {
        logErr('ICS Widget: Failed to parse stored user info');
      }
    }

    // A returning visitor's conversation is fetched before the panel is opened,
    // so the first paint is instant. Only ever a stored conversation: creating
    // one here would burn the chatbot owner's monthly conversation limit.
    if (conversationId) {
      clearTranscript(conversationId);
      fetchTranscript();
    }
  }

  // Load chatbot configuration
  function loadChatbotConfig() {
    log('ICS Widget: Loading config for chatbot:', chatbotId);

    fetch(apiUrl + '/api/chatbots/' + chatbotId, {
      method: 'GET',
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (response) {
        log('ICS Widget: Config response status:', response.status);
        if (!response.ok) {
          var httpError = new Error('HTTP error! status: ' + response.status);
          httpError.status = response.status;
          throw httpError;
        }
        return response.json();
      })
      .then(function (data) {
        chatbotConfig = data;
        log('ICS Widget: Config loaded successfully:', chatbotConfig);
        applyConfig();

        // Don't automatically load messages or open widget on page load
        // Messages will be loaded when widget is opened by user
      })
      .catch(function (error) {
        logErr('ICS Widget: Failed to load config:', error);
        // The server refused this chatbot ID (unknown, deleted, inactive or not allowed on this site):
        // fail quietly by removing the widget instead of showing a chat that cannot work.
        if (error && (error.status === 400 || error.status === 403 || error.status === 404 || error.status === 410)) {
          var staleHost = window['document'].getElementById('ics-widget-host');
          if (staleHost && staleHost.parentNode) staleHost.parentNode.removeChild(staleHost);
          shadowRoot = null;
          return;
        }
        // Use default config
        chatbotConfig = {
          name: 'Support',
          welcomeMessage: 'Hello! How can I help you?',
          primaryColor: BRAND_ACCENT,
          position: 'bottom-right',
          aiEnabled: true,
        };
        applyConfig();
      });
  }

  const BRAND_ACCENT = '#436CF4';
  // Old hard-coded widget palettes; a bot still storing one gets the current brand color
  const LEGACY_CHAT_COLORS = ['#173d4d', '#0f2b37', '#122f3c', '#0e2a35'];
  const FALLBACK_FONT_STACK = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  function normalizeHex(color) {
    const c = String(color || '').trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(c)) return c;
    if (/^#[0-9a-f]{3}$/.test(c)) {
      return '#' + c.slice(1).split('').map(function (d) { return d + d; }).join('');
    }
    return null;
  }

  function resolveAccentColor(stored) {
    const hex = normalizeHex(stored);
    if (!hex || LEGACY_CHAT_COLORS.indexOf(hex) !== -1) return BRAND_ACCENT;
    return hex;
  }

  function fontStack(value) {
    const name = String(value || '').trim();
    if (!name) return null;
    if (name.indexOf(',') !== -1) return name;
    return '"' + name.replace(/^["']|["']$/g, '') + '", ' + FALLBACK_FONT_STACK;
  }


  function rgbTriple(hex) {
    return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }).join(' ');
  }

  function shade(hex, amount) {
    return 'rgb(' + rgbTriple(hex).split(' ').map(function (v) {
      return Math.round(Number(v) * (1 - amount));
    }).join(' ') + ')';
  }

  // Apply configuration: the stylesheet owns every visual, this only feeds it tokens
  function applyConfig() {
    if (!chatbotConfig) return;

    const appearance = chatbotConfig.appearanceSettings || {};
    const accent = resolveAccentColor(chatbotConfig.primaryColor);
    const root = getElement('ics-widget');

    const tokens = {
      '--ics-accent': accent,
      '--ics-accent-rgb': rgbTriple(accent),
      '--ics-accent-hover': shade(accent, 0.18),
      '--ics-accent-press': shade(accent, 0.28),
      '--ics-font': fontStack(appearance.fontFamily),
      '--ics-msg-size': appearance.fontSize ? appearance.fontSize + 'px' : null
    };

    if (root) {
      Object.keys(tokens).forEach(function (name) {
        if (tokens[name]) root.style.setProperty(name, tokens[name]);
      });
    }

    const title = getElement('ics-title');
    if (chatbotConfig.name && title) {
      title.textContent = chatbotConfig.name;
    }

    const button = getElement('ics-button');
    if (button) {
      if (appearance.buttonStyle === 'outline') {
        button.classList.add('ics-button-outline');
      } else {
        button.classList.remove('ics-button-outline');
      }
    }

    // Apply position
    const position = appearance.position || chatbotConfig.position || 'bottom-right';
    const chatWindow = getElement('ics-chat-window');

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
        button.style.left = '20px';
        chatWindow.style.right = 'auto';
        chatWindow.style.left = '20px';
        chatWindow.style.setProperty('--ics-origin', 'bottom left');
      } else if (position === 'top-right') {
        button.style.bottom = 'auto';
        button.style.top = '20px';
        chatWindow.style.bottom = 'auto';
        chatWindow.style.top = '20px';
        chatWindow.style.setProperty('--ics-origin', 'top right');
      } else if (position === 'top-left') {
        button.style.bottom = 'auto';
        button.style.top = '20px';
        button.style.right = 'auto';
        button.style.left = '20px';
        chatWindow.style.bottom = 'auto';
        chatWindow.style.top = '20px';
        chatWindow.style.right = 'auto';
        chatWindow.style.left = '20px';
        chatWindow.style.setProperty('--ics-origin', 'top left');
      } else {
        button.style.right = '20px';
        button.style.bottom = '20px';
        chatWindow.style.right = '20px';
        chatWindow.style.bottom = '20px';
        chatWindow.style.setProperty('--ics-origin', 'bottom right');
      }
    }
  }

  function panelMotionMs() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320;
  }

  function setLauncherOpen(button, open) {
    if (!button) return;
    button.classList.toggle('hidden', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.setAttribute('aria-label', open ? 'Close chat' : 'Open chat');
  }

  // Toggle chat window. The panel grows out of the launcher and folds back into it.
  // Closing the panel from a conversation the visitor took part in asks whether to end it first.
  function toggleChat() {
    if (isOpen) {
      askToEndThen(togglePanel);
      return;
    }
    togglePanel();
  }

  function togglePanel() {
    const chatWindow = getElement('ics-chat-window');
    const button = getElement('ics-button');
    if (!chatWindow) return;

    if (isOpen) {
      isOpen = false;
      chatWindow.classList.remove('open');
      chatWindow.classList.add('closing');
      chatWindow.setAttribute('aria-hidden', 'true');
      closeMenu();
      stopHeartbeat();
      if (panelCloseTimer) clearTimeout(panelCloseTimer);
      panelCloseTimer = setTimeout(function () {
        chatWindow.classList.remove('closing');
        setLauncherOpen(button, false);
        panelCloseTimer = null;
      }, panelMotionMs());
      return;
    }

    if (panelCloseTimer) {
      clearTimeout(panelCloseTimer);
      panelCloseTimer = null;
    }
    isOpen = true;
    chatWindow.classList.remove('closing');
    chatWindow.classList.remove('open');
    void chatWindow.offsetWidth;
    chatWindow.classList.add('open');
    chatWindow.setAttribute('aria-hidden', 'false');
    setLauncherOpen(button, true);

    if (userInfo) {
      showConversationListView();
    } else {
      showUserForm();
    }
  }

  // Show user information form
  function showUserForm() {
    const form = getElement('ics-user-form');
    const messages = getElement('ics-messages');
    const inputArea = getElement('ics-input-area');
    const listView = getElement('ics-conversations-list');
    const resetBtn = getElement('ics-reset-form');

    if (form && messages && inputArea) {
      form.style.display = 'block';
      messages.style.display = 'none';
      inputArea.style.display = 'none';
      if (listView) listView.style.display = 'none';
      showingForm = true;

      // A previous start attempt may have left the button in its pending state
      const submitBtn = getElement('ics-form-submit');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Continue';
      }

      // Focus on name input
      setTimeout(function () {
        const nameInput = getElement('ics-form-name');
        if (nameInput) nameInput.focus();
      }, 100);

      // Close menu if open
      closeMenu();
    }
  }

  // Hide user form and show conversation list
  function hideUserForm() {
    const form = getElement('ics-user-form');
    const messages = getElement('ics-messages');
    const inputArea = getElement('ics-input-area');
    const listView = getElement('ics-conversations-list');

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
    localStorage.removeItem('ics_user_info_' + chatbotId);
    localStorage.removeItem('ics_conversation_' + chatbotId);
    userInfo = null;

    // Clear conversation
    stopMessagePolling();
    stopHeartbeat();
    clearTranscript();
    conversationId = null;
    conversationState = null;
    pendingMessage = null;
    startPromise = null;

    // Reset form fields
    const nameInput = getElement('ics-form-name');
    const emailInput = getElement('ics-form-email');
    const subjectInput = getElement('ics-form-subject');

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
    const nameInput = getElement('ics-form-name');
    const emailInput = getElement('ics-form-email');
    const subjectInput = getElement('ics-form-subject');
    const submitBtn = getElement('ics-form-submit');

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
    localStorage.setItem('ics_user_info_' + chatbotId, JSON.stringify(userInfo));

    if (subject) {
      pendingMessage = subject;
    }

    conversationId = null;
    conversationState = null;
    localStorage.removeItem('ics_conversation_' + chatbotId);

    // The panel moves to the chat view straight away; the conversation id
    // arrives in the background and the welcome bubble follows it.
    showChatView();

    openConversation().then(function (started) {
      if (!started || !conversationId) return;
      if (!pendingMessage) return;
      const initialQuery = pendingMessage;
      pendingMessage = null;
      if (userInfo) userInfo.subject = '';
      sendMessage(initialQuery);
    }).catch(function () {
      // Keep whatever was typed and let the visitor retry the same screen
      showUserForm();
    });
  }

  // ---------------------------------------------------------------------------
  // Transcript transport
  //
  // One function owns "fetch messages and reconcile them against the store".
  // The initial load and every poll tick go through it, which is what stops the
  // two from painting the same message twice.
  // ---------------------------------------------------------------------------
  const TRANSCRIPT_PAGE_SIZE = 50;

  function applyTranscriptPayload(data) {
    const messages = Array.isArray(data.messages) ? data.messages : [];

    if (data.conversation) {
      conversationState = data.conversation;
      updateHumanBar(data.conversation.status);
    }
    store.conversationId = conversationId;
    if (typeof data.nextCursor === 'string' && data.nextCursor) store.cursor = data.nextCursor;
    else if (!store.cursor && messages.length) {
      store.cursor = messages[messages.length - 1].createdAt;
    }

    const added = [];
    messages.forEach(function (msg) {
      if (applyMessage(msg) === 'added') added.push(msg);
    });

    const sorted = store.order.slice().sort(function (a, b) {
      const left = new Date((store.byId[a] && store.byId[a].createdAt) || 0).getTime();
      const right = new Date((store.byId[b] && store.byId[b].createdAt) || 0).getTime();
      return left - right;
    });
    const reordered = sorted.some(function (id, index) { return store.order[index] !== id; });
    if (reordered) store.order = sorted;

    if ((store.rendered === 0 && store.order.length) || reordered) {
      renderTranscript(store.order.map(function (id) { return store.byId[id]; }));
    } else if (added.length) {
      added.forEach(function (msg) { appendRow(msg); });
    }

    if (added.length) {
      const last = messages[messages.length - 1];

      const entry = {
        id: conversationId,
        lastMessage: (last && last.content) || 'File sent',
        updatedAt: (last && last.createdAt) || new Date().toISOString()
      };
      if (conversationState && conversationState.status) entry.status = conversationState.status;
      updateConversationInList(entry);
      if (isOpen && currentView === 'list') renderConversationsList();
    }

    updateInputState();

    if (isConversationClosed()) {
      stopMessagePolling();
      stopHeartbeat();
      applyClosedConversationUi();
    }
  }

  function fetchTranscript() {
    if (!conversationId) return Promise.resolve(false);

    const conversation = conversationId;
    const generation = store.generation;
    const query = store.cursor
      ? '?after=' + encodeURIComponent(store.cursor)
      : '?limit=' + TRANSCRIPT_PAGE_SIZE;

    return fetch(apiUrl + '/api/conversations/' + conversation + '/messages' + query, {
      method: 'GET',
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (response) {
        if (generation !== store.generation || conversation !== conversationId) return null;

        if (response.status === 404 || response.status === 403) {
          log('Transcript rejected for', conversation, '- clearing it');
          stopMessagePolling();
          stopHeartbeat();
          clearVisitorConversation(conversation);
          showConversationListView();
          return null;
        }
        if (!response.ok) return null;
        return response.json();
      })
      .then(function (data) {
        if (!data) return false;
        // The visitor switched conversations while this request was in flight
        if (generation !== store.generation || conversation !== conversationId) {
          log('Discarding stale transcript response');
          return false;
        }
        applyTranscriptPayload(data);
        return true;
      })
      .catch(function (err) {
        logErr('Transcript fetch failed:', err);
        return false;
      });
  }

  // Polling is a self-scheduling chain rather than a fixed interval: the cadence
  // follows whether the panel is open or the tab is visible, and backs off when
  // requests fail instead of hammering a broken endpoint every 2 seconds.
  const POLL_OPEN_MS = 2000;
  const POLL_CLOSED_MS = 10000;
  const POLL_HIDDEN_MS = 4000;
  const POLL_MAX_MS = 30000;

  let pollTimer = null;
  let pollingEnabled = false;
  let pollFailures = 0;

  // Heartbeat for online status tracking
  let heartbeatInterval = null;

  function pollDelayMs() {
    const base = document.hidden ? POLL_HIDDEN_MS : (isOpen ? POLL_OPEN_MS : POLL_CLOSED_MS);
    if (!pollFailures) return base;
    return Math.min(base * Math.pow(2, Math.min(pollFailures, 4)), POLL_MAX_MS);
  }

  function scheduleNextPoll() {
    clearTimeout(pollTimer);
    pollTimer = null;
    if (!pollingEnabled) return;
    pollTimer = setTimeout(runPoll, pollDelayMs());
  }

  function runPoll() {
    if (!pollingEnabled) return;
    if (!conversationId) {
      stopMessagePolling();
      return;
    }
    fetchTranscript().then(function (applied) {
      pollFailures = applied ? 0 : pollFailures + 1;
      scheduleNextPoll();
    });
  }

  function startMessagePolling() {
    if (pollingEnabled) return;
    pollingEnabled = true;
    pollFailures = 0;
    runPoll();
  }

  function stopMessagePolling() {
    pollingEnabled = false;
    clearTimeout(pollTimer);
    pollTimer = null;
  }

  // Catch up immediately when the visitor comes back to the tab
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && pollingEnabled) {
      pollFailures = 0;
      runPoll();
    }
  });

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
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit',
    })
      .then(function (response) {
        if (!response.ok) {
          log('ICS Widget: Heartbeat failed:', response.status);
        }
      })
      .catch(function (error) {
        logErr('ICS Widget: Heartbeat error:', error);
      });
  }

  // ---------------------------------------------------------------------------
  // Send path
  //
  // Anything the visitor produces (text, attachment, form subject) becomes a
  // local store row first and adopts its server id when the POST answers. The
  // AI reply is registered the same way, so the poll and the reply reconcile
  // through one store and a message can be painted at most once.
  // ---------------------------------------------------------------------------

  // Persist a row and reconcile the local bubble with the saved record.
  function saveMessageRow(payload, localId) {
    const conversation = conversationId;

    return fetch(apiUrl + '/api/conversations/' + conversation + '/messages', {
      method: 'POST',
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            throw new Error(data.error || 'Message could not be saved (HTTP ' + response.status + ')');
          });
        }
        return response.json();
      })
      .then(function (saved) {
        if (!saved || !saved.id) return saved;
        if (conversation !== conversationId) return saved;

        // A de-duplicated send comes back with an id the store already holds,
        // so this bubble was a repeat: drop it and keep one copy.
        if (localId && store.byId[saved.id] && !store.byId[saved.id].local) {
          removeLocalRow(localId);
          return saved;
        }

        applyMessage(saved);
        return saved;
      });
  }

  // Paint the AI reply. The saved reply can also arrive through the poll before this
  // response does, so it goes through applyMessage and is painted at most once.
  function addAiReplyRow(data, fallbackText) {
    const products = Array.isArray(data.products) ? data.products : [];
    const orders = Array.isArray(data.orders) ? data.orders : [];
    let content = (data.cleanText && data.cleanText.trim()) ||
      (data.response && data.response.trim()) || '';

    if (!content && !products.length && !orders.length) {
      content = fallbackText || 'Sorry, response could not be generated. Please try again.';
    }

    const serverId = data.messageId || data.id || null;
    const row = {
      id: serverId || newLocalId(),
      local: !serverId,
      sender: 'BOT',
      content: content,
      createdAt: new Date().toISOString(),
      products: products,
      orders: orders,
      sources: Array.isArray(data.sources) ? data.sources : null
    };

    if (serverId) {
      // If the poll already stored this id and the stream also painted a local
      // bubble, drop the local one so the reply is not shown twice.
      if (store.activeStreamId && store.activeStreamId !== serverId && store.byId[serverId] && store.byId[store.activeStreamId]) {
        if (store.streamState && store.streamState.id === store.activeStreamId) store.streamState.id = serverId;
        removeLocalRow(store.activeStreamId);
        store.activeStreamId = null;
      }
      // The poll may already have painted this saved reply; only paint it if it is new.
      // Products/orders from the response are merged onto the stored row either way.
      const result = applyMessage(row);
      if (result === 'added') {
        appendRow(row, true);
      } else if (products.length || orders.length) {
        // The poll painted the plain saved text first; the cards only come with the
        // AI response, so repaint that one bubble in place with them.
        const node = messageNode(serverId);
        if (node && node.parentNode) {
          const fragment = document.createDocumentFragment();
          const fresh = renderMessageRow(store.byId[serverId], fragment);
          if (fresh) node.parentNode.replaceChild(fresh, node);
        }
      }
      return store.byId[serverId];
    }

    // No server id (the save failed): register the fingerprint so a later echo is adopted.
    registerRow(row);
    appendRow(row, true);
    return row;
  }

  function applyAiReplyFlags(data) {
    if (data.humanAgentRequested) {
      updateConversationInList({ id: conversationId, status: 'WAITING_FOR_HUMAN' });
      conversationState = Object.assign({}, conversationState || {}, { id: conversationId, status: 'WAITING_FOR_HUMAN' });
      updateHumanBar('WAITING_FOR_HUMAN');
      // The model reply is already painted. A second local acknowledgement
      // stacked on top of it and the two bubbles overlapped.
      var ack = ((data.cleanText || data.response || '') + '').trim();
      if (!ack) {
        addLocalMessage('A human agent has been notified and will assist you shortly. Please wait.', 'BOT');
      }
    }

    if (data.conversationEnded) {
      updateConversationInList({ id: conversationId, status: 'RESOLVED' });
      if (conversationState) conversationState.status = 'RESOLVED';
      updateInputState();
      stopMessagePolling();
    }
  }

  function paintStreamBubble(state, text) {
    if (!state.id) {
      state.id = addLocalMessage(text, 'BOT');
      store.activeStreamId = state.id;
      hideTyping();
      return;
    }
    if (store.byId[state.id]) store.byId[state.id].content = text;
    const node = messageNode(state.id);
    const span = node && node.querySelector('.ics-message-content span');
    if (span) span.innerHTML = parseMarkdown(text);
    const container = messagesEl();
    if (container) scrollToBottom(container, false);
  }

  function readAiStream(response, generation, conversation) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    const state = { id: null };
    store.streamState = state;
    let donePayload = null;

    function consume(block) {
      const lines = block.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].indexOf('data:') !== 0) continue;
        const raw = lines[i].slice(5).trim();
        if (!raw) continue;
        let evt;
        try {
          evt = JSON.parse(raw);
        } catch (e) {
          continue;
        }
        if (generation !== store.generation || conversation !== conversationId) continue;
        if (evt.type === 'ready') {
          continue;
        } else if (evt.type === 'delta' && evt.text) {
          state.text = (state.text || '') + evt.text;
          paintStreamBubble(state, replyTextOnly(state.text));
        } else if (evt.type === 'done') {
          donePayload = evt;
          const finalText = replyTextOnly(evt.cleanText || state.text || '');
          if (finalText) paintStreamBubble(state, finalText);
          attachReplyOptions(state.id, evt.suggestions);
          attachSources(state.id, evt.sources);
          if (state.id && store.byId[state.id] && Array.isArray(evt.sources)) store.byId[state.id].sources = evt.sources;
          if (state.id && store.byId[state.id]) {
            forgetPending(state.id);
            store.byId[state.id].content = finalText;
            const key = messageFingerprint('BOT', finalText);
            if (!store.pending[key]) store.pending[key] = [];
            store.pending[key].push(state.id);
          }
        } else if (evt.type === 'error') {
          throw new Error(evt.error || 'AI response failed');
        }
      }
    }

    function pump() {
      return reader.read().then(function (result) {
        if (result.done) {
          hideTyping();
          const payload = donePayload || { response: state.text || '', cleanText: state.text || '' };
          payload._streamed = true;
          return payload;
        }
        buffer += decoder.decode(result.value, { stream: true });
        let split;
        while ((split = buffer.indexOf('\n\n')) >= 0) {
          consume(buffer.slice(0, split));
          buffer = buffer.slice(split + 2);
        }
        return pump();
      });
    }

    return pump();
  }

  function requestAiReply(body, fallbackText, signal) {
    if (!conversationId) {
      logErr('No conversation ID, cannot request a reply');
      return Promise.resolve(null);
    }

    const conversation = conversationId;
    const generation = store.generation;
    showTyping();

    const payload = {
      chatbotId: chatbotId,
      conversationId: conversation,
      stream: true
    };
    Object.keys(body).forEach(function (key) { payload[key] = body[key]; });
    if (typeof window.ICS_WOO_VISITOR === 'string' && window.ICS_WOO_VISITOR) {
      payload.wooVisitorToken = String(window.ICS_WOO_VISITOR).slice(0, 2000);
    }

    return fetch(apiUrl + '/api/ai/chat?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify(payload),
      signal: signal
    })
      .then(function (response) {
        if (!response.ok) {
          hideTyping();
          return response.json().catch(function () { return {}; }).then(function (data) {
            throw new Error(data.error || 'AI response failed (HTTP ' + response.status + ')');
          });
        }
        const type = response.headers.get('content-type') || '';
        if (type.indexOf('text/event-stream') === -1 || !response.body) {
          hideTyping();
          return response.json();
        }
        return readAiStream(response, generation, conversation);
      })
      .then(function (data) {
        if (generation !== store.generation || conversation !== conversationId) {
          log('Discarding stale AI reply');
          return data;
        }
        if (data && data.aiPaused) {
          if (conversationState) conversationState.aiEnabled = false;
          return data;
        }
        if (data && data._streamed) {
          if (data.messageId || (data.products && data.products.length) || (data.orders && data.orders.length)) {
            addAiReplyRow(data, fallbackText);
          }
          store.streamState = null;
          store.activeStreamId = null;
          applyAiReplyFlags(data);
          return data;
        }
        addAiReplyRow(data, fallbackText);
        applyAiReplyFlags(data);
        return data;
      })
      .catch(function (err) {
        hideTyping();
        if (err && err.name === 'AbortError') return null;
        logErr('AI request failed:', err);
        if (generation === store.generation && conversation === conversationId) {
          addLocalMessage('I couldn\'t finish an answer for that. Please ask again, or say you\'d like to talk to a person.', 'BOT');
        }
        return null;
      });
  }

  // One model request at a time. A second send waits until the first reply is
  // saved, so two messages a second apart are not answered as one combined turn.
  let outbound = Promise.resolve();
  function enqueueOutbound(task) {
    const run = outbound.then(task, task);
    outbound = run.then(function () { return null; }, function () { return null; });
    return run;
  }

  function sendMessageToBackend(message) {
    return enqueueOutbound(function () {
      return requestAiReply({ message: message });
    });
  }

  function sendPDFToAI(message, pdfUrl) {
    return enqueueOutbound(function () {
      return requestAiReply(
        { message: message, pdfUrl: pdfUrl },
        'Sorry, I could not read that PDF. Please try again.'
      );
    });
  }

  function sendImageToAI(message, imageUrl) {
    return enqueueOutbound(function () {
      return requestAiReply(
        { message: message, imageUrl: imageUrl },
        'Sorry, I cannot analyze the image at the moment. Please try again.'
      );
    });
  }

  // Send message (from user input or programmatically)
  function sendMessage(textParam) {
    const input = getElement('ics-input');
    const sendBtn = getElement('ics-send-btn');

    const message = (typeof textParam === 'string' && textParam.trim())
      ? textParam.trim()
      : (input ? input.value.trim() : '');

    if (!message && !selectedFile) return;

    if (!conversationId) {
      // The composer is live before the create POST lands: wait for the
      // in-flight conversation instead of telling the visitor to refresh.
      const enableComposer = function () {
        if (input) input.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
        if (input && isOpen) input.focus();
      };
      if (input) input.disabled = true;
      if (sendBtn) sendBtn.disabled = true;
      openConversation()
        .then(function () { enableComposer(); sendMessage(textParam); })
        .catch(enableComposer);
      return;
    }

    if (isConversationClosed()) {
      showError('This conversation is closed. Please start a new conversation.');
      return;
    }

    if (input) input.disabled = true;
    if (sendBtn) sendBtn.disabled = true;

    // Attachments take the upload path, which saves and paints the row
    if (selectedFile) {
      uploadFile(selectedFile, message);
      return;
    }

    const localId = addLocalMessage(message, 'USER');

    if (input && !textParam) {
      input.value = '';
      input.style.height = 'auto';
    }

    // Keep the composer usable while the AI thinks
    setTimeout(function () {
      if (input) input.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
      if (input && isOpen) input.focus();
    }, 300);

    // Save and the model request run together. The reply uses the text in this
    // request, so it does not wait for the message row to be stored first.
    // The outbound queue still keeps the next message behind this reply.
    return enqueueOutbound(function () {
      const aiAbort = typeof AbortController === 'function' ? new AbortController() : null;
      if (conversationState && conversationState.aiEnabled === false) {
        return saveMessageRow({ content: message, sender: 'USER' }, localId).catch(function (err) {
          logErr('Failed to save user message:', err);
          showSendFailure(message, localId);
        });
      }
      const aiPromise = requestAiReply({ message: message }, undefined, aiAbort ? aiAbort.signal : undefined);
      const savePromise = saveMessageRow({ content: message, sender: 'USER' }, localId).catch(function (err) {
        if (aiAbort) aiAbort.abort();
        hideTyping();
        logErr('Failed to save user message:', err);
        showSendFailure(message, localId);
      });
      return Promise.all([aiPromise, savePromise]);
    });
  }

  // Upload a file, save it as a message, then ask the AI about it
  function uploadFile(file, message) {
    const input = getElement('ics-input');
    const sendBtn = getElement('ics-send-btn');
    const conversation = conversationId;

    var problem = attachmentError(file);
    if (problem) {
      showError(problem);
      removeSelectedFile();
      if (input) input.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('chatbotId', chatbotId);
    formData.append('conversationId', conversation);

    return fetch(apiUrl + '/api/upload?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: visitorHeaders({ json: false }),
      body: formData,
    })
      .then(function (response) {
        if (!response.ok) {
          return response.json().catch(function () {
            return { error: response.status === 413 ? 'File must be 4 MB or smaller.' : 'Upload failed' };
          }).then(function (data) {
            throw new Error(data.error || (response.status === 413 ? 'File must be 4 MB or smaller.' : 'Upload failed'));
          });
        }
        return response.json();
      })
      .then(function (data) {
        if (input) {
          input.value = '';
          input.style.height = 'auto';
        }
        removeSelectedFile();

        const rawUrl = data.signedUrl || data.url || '';
        const fileUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : apiUrl + rawUrl;

        // Paint the attachment immediately; the saved record adopts this bubble
        const localId = addLocalMessage(message || '', 'USER', {
          fileUrl: fileUrl,
          fileName: data.filename,
          fileType: data.type
        });

        return saveMessageRow({
          content: message || '',
          sender: 'USER',
          fileUrl: data.url,
          fileName: data.filename,
          fileType: data.type,
          fileSize: data.size
        }, localId).then(function () { return data; });
      })
      .then(function (data) {
        if (conversation !== conversationId) return;

        const rawUrl = data.signedUrl || data.url || '';
        const fileUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : apiUrl + rawUrl;
        if (conversationState && conversationState.aiEnabled === false) return;
        if (data.type && data.type.indexOf('image/') === 0) {
          sendImageToAI(message || 'Can you analyze this image?', fileUrl);
        } else if (data.type === 'application/pdf') {
          sendPDFToAI(message || 'Can you analyze this PDF? Summarize the key points.', fileUrl);
        } else if (message) {
          sendMessageToBackend(message);
        }
      })
      .catch(function (error) {
        logErr('Upload error:', error);
        showError('Failed to upload file: ' + (error && error.message ? error.message : 'please try again'));
      })
      .then(function () {
        setTimeout(function () {
          if (input) input.disabled = false;
          if (sendBtn) sendBtn.disabled = false;
          if (input && isOpen) input.focus();
        }, 300);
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

    const emojiPicker = getElement('ics-emoji-picker');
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
    const emojiPicker = getElement('ics-emoji-picker');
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
    const emojiPicker = getElement('ics-emoji-picker');
    if (emojiPicker) {
      emojiPicker.style.display = 'none';
      emojiPickerOpen = false;
    }
  }

  function setMenuExpanded(open) {
    const btn = getElement('ics-menu-btn');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  // Toggle menu
  function toggleMenu() {
    const menuDropdown = getElement('ics-menu-dropdown');
    if (!menuDropdown) return;

    if (!menuOpen) {
      menuDropdown.classList.add('open');
      menuOpen = true;
      setMenuExpanded(true);
    } else {
      closeMenu();
    }
  }

  // Close menu
  function closeMenu() {
    const menuDropdown = getElement('ics-menu-dropdown');
    if (menuDropdown) {
      menuDropdown.classList.remove('open');
      menuDropdown.style.display = '';
      menuDropdown.style.left = '';
      menuDropdown.style.top = '';
    }
    menuOpen = false;
    setMenuExpanded(false);
  }

  // Show conversation list view
  function showConversationListView() {
    const listView = getElement('ics-conversations-list');
    const messagesView = getElement('ics-messages');
    const inputArea = getElement('ics-input-area');
    const form = getElement('ics-user-form');

    if (listView) listView.style.display = 'block';
    if (messagesView) messagesView.style.display = 'none';
    if (inputArea) inputArea.style.display = 'none';
    if (form) form.style.display = 'none';
    showingForm = false;

    // Hide rating footer when showing conversation list
    hideRatingFooter();

    // Hide back button when showing conversation list
    hideBackButton();

    currentView = 'list';
    renderConversationsList();
  }

  // Show chat view
  function showChatView() {
    const listView = getElement('ics-conversations-list');
    const messagesView = getElement('ics-messages');
    const inputArea = getElement('ics-input-area');
    const form = getElement('ics-user-form');

    if (listView) listView.style.display = 'none';
    if (messagesView) messagesView.style.display = 'block';
    if (inputArea) inputArea.style.display = 'flex';
    if (form) form.style.display = 'none';
    showingForm = false;

    // Hide rating footer when showing new chat
    hideRatingFooter();

    // Check if conversation is closed/resolved and disable input
    updateInputState();

    currentView = 'chat';
    showBackButton();
  }

  // Update input state based on conversation status
  function updateInputState() {
    const input = getElement('ics-input');
    const sendBtn = getElement('ics-send-btn');
    const fileBtn = getElement('ics-file-btn');
    const inputArea = getElement('ics-input-area');

    if (!conversationId) return;

    const listed = conversations.find(c => c.id === conversationId);
    const status = (conversationState && conversationState.status) ||
      (listed && listed.status) || 'OPEN';
    const isClosed = status === 'CLOSED' || status === 'RESOLVED';

    if (isClosed) {
      if (input) {
        input.disabled = true;
        input.placeholder = 'This conversation has ended.';
      }
      if (sendBtn) sendBtn.disabled = true;
      if (fileBtn) fileBtn.disabled = true;
      if (inputArea) inputArea.style.opacity = '0.5';

      showRatingOrThanks();
    } else {
      if (input) {
        input.disabled = false;
        input.placeholder = 'Write a message';
      }
      if (sendBtn) sendBtn.disabled = false;
      if (fileBtn) fileBtn.disabled = false;
      if (inputArea) inputArea.style.opacity = '1';

      hideRatingFooter();
    }
    updateHumanBar(status);
  }

  // "Talk to a person" is on screen for the whole chat, not only when the AI
  // gives up. Hidden once a person has been asked for or has joined.
  function updateHumanBar(status) {
    const bar = getElement('ics-human-bar');
    const note = getElement('ics-human-note');
    const btn = getElement('ics-human-btn');
    const headerStatus = getElement('ics-status');
    if (!bar) return;
    const st = status || (conversationState && conversationState.status) || 'OPEN';
    const ended = st === 'CLOSED' || st === 'RESOLVED';
    const joined = !!(conversationState && conversationState.humanJoined);
    const waiting = st === 'WAITING_FOR_HUMAN';
    const aiOn = !conversationState || conversationState.aiEnabled !== false;

    if (headerStatus) {
      headerStatus.textContent = joined ? 'A person from our team is here'
        : waiting ? 'Waiting for a person to join'
        : aiOn ? 'AI assistant · a person can join'
        : 'Online';
    }
    if (!conversationId || ended || joined || waiting || !aiOn) {
      bar.classList.remove('ics-show');
      return;
    }
    if (note) note.textContent = "You're chatting with an AI assistant.";
    if (btn) { btn.disabled = false; btn.textContent = 'Talk to a person'; }
    bar.classList.add('ics-show');
  }

  function requestPerson() {
    const btn = getElement('ics-human-btn');
    if (!conversationId || (btn && btn.disabled)) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Asking…'; }
    fetch(apiUrl + '/api/conversations/' + conversationId + '/widget', {
      method: 'PATCH',
      headers: visitorHeaders(),
      body: JSON.stringify({ handoff: true }),
    })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (result) {
        if (!result.ok) throw new Error((result.data && result.data.error) || 'failed');
        conversationState = Object.assign({}, conversationState || {}, { id: conversationId, status: 'WAITING_FOR_HUMAN' });
        updateConversationInList({ id: conversationId, status: 'WAITING_FOR_HUMAN' });
        updateHumanBar('WAITING_FOR_HUMAN');
        // The notice is saved on the server; fetch it now rather than at the next poll.
        fetchTranscript();
        startMessagePolling();
      })
      .catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = 'Try again'; }
      });
  }

  // Show back button
  function showBackButton() {
    const backBtn = getElement('ics-back-btn');
    if (backBtn) backBtn.style.display = 'flex';
  }

  // Hide back button
  function hideBackButton() {
    const backBtn = getElement('ics-back-btn');
    if (backBtn) backBtn.style.display = 'none';
  }

  // Render conversations list
  function renderConversationsList() {
    const container = getElement('ics-recent-conversations');
    const noConversations = getElement('ics-no-conversations');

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
      convItem.className = 'ics-conv-item';
      convItem.onclick = function () {
        selectConversation(conv.id);
      };

      const lastMessage = conv.lastMessage || 'No message';
      const ended = conv.status === 'CLOSED' || conv.status === 'RESOLVED';
      const date = conv.updatedAt ? new Date(conv.updatedAt).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }) : '';

      convItem.innerHTML = `
        <div class="ics-conv-item-top">
          <div class="ics-conv-item-title">Conversation ${conv.id.substring(0, 8)}</div>
          <div class="ics-conv-item-date">${date}</div>
        </div>
        <div class="ics-conv-item-preview">${escapeHtml(lastMessage)}</div>
        <div class="ics-conv-item-status ${ended ? 'closed' : 'active'}">${ended ? 'Ended · Tap to continue' : 'Active'}</div>
      `;

      container.appendChild(convItem);
    });
  }

  // Start new conversation
  function startNewConversation() {
    stopMessagePolling();
    stopHeartbeat();
    clearTranscript();
    conversationState = null;
    conversationId = null;
    pendingMessage = null;
    startPromise = null;
    localStorage.removeItem('ics_conversation_' + chatbotId);

    const nameInput = getElement('ics-form-name');
    const emailInput = getElement('ics-form-email');
    const subjectInput = getElement('ics-form-subject');
    if (userInfo) {
      if (nameInput) nameInput.value = userInfo.name || '';
      if (emailInput) emailInput.value = userInfo.email || '';
      if (subjectInput) subjectInput.value = userInfo.subject || '';
    }

    showUserForm();
  }

  // Select a conversation from the list
  function selectConversation(convId) {
    if (!convId) return;

    stopMessagePolling();
    stopHeartbeat();
    conversationId = convId;
    localStorage.setItem('ics_conversation_' + chatbotId, convId);
    log('Selected conversation:', convId);

    // The prefetch already painted this transcript: show it and start following
    // it from its cursor, instead of clearing and refetching the whole tail.
    if (store.conversationId === convId && store.rendered > 0) {
      showChatView();
      followConversation();
      return;
    }

    clearTranscript(convId);
    conversationState = null;

    showChatView();
    resumeConversation();
  }

  // Insert emoji into input
  function insertEmoji(emoji) {
    const input = getElement('ics-input');
    if (!input) return;

    const start = input.selectionStart;
    const end = input.selectionEnd;
    const text = input.value;

    input.value = text.substring(0, start) + emoji + text.substring(end);
    input.selectionStart = input.selectionEnd = start + emoji.length;
    input.focus();

    closeEmojiPicker();
  }

  var MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
  var ATTACHMENT_EXTENSIONS = {
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/gif': ['gif'],
    'image/webp': ['webp'],
    'application/pdf': ['pdf'],
    'application/msword': ['doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
    'text/plain': ['txt']
  };

  function attachmentError(file) {
    if (!file) return '';
    if (file.size > MAX_ATTACHMENT_BYTES) return 'File must be 4 MB or smaller.';
    var ext = ((file.name || '').split('.').pop() || '').toLowerCase();
    var allowed = ATTACHMENT_EXTENSIONS[file.type];
    if (!allowed || allowed.indexOf(ext) === -1) {
      return 'That file type is not supported. Use an image, PDF, Word document, or text file.';
    }
    return '';
  }

  // Handle file selection. Size and type are rejected here, before Send.
  function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    var problem = attachmentError(file);
    if (problem) {
      showError(problem);
      e.target.value = '';
      return;
    }

    selectedFile = file;
    showFilePreview(file);
  }

  // Show file preview
  function showFilePreview(file) {
    const preview = getElement('ics-file-preview');
    const fileInfo = getElement('ics-file-info');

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
    const preview = getElement('ics-file-preview');
    const fileInput = getElement('ics-file-input');

    if (preview) preview.style.display = 'none';
    if (fileInput) fileInput.value = '';
  }

  // Initialize Speech Recognition
  function initializeSpeechRecognition() {
    // Check if browser supports speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      log('ICS Widget: Speech recognition not supported in this browser');
      const micBtn = getElement('ics-mic-btn');
      if (micBtn) {
        micBtn.style.display = 'none'; // Hide button if not supported
      }
      return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false; // Stop after user stops speaking
    recognition.interimResults = true; // Show interim results
    recognition.lang = 'en-US';

    recognition.onstart = function () {
      log('ICS Widget: Speech recognition started');
      isRecording = true;
      const micBtn = getElement('ics-mic-btn');
      if (micBtn) {
        micBtn.classList.add('recording');
        micBtn.setAttribute('title', 'Recording... Click to stop');
      }
    };

    recognition.onresult = function (event) {
      const input = getElement('ics-input');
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
      logErr('ICS Widget: Speech recognition error:', event.error);
      isRecording = false;
      const micBtn = getElement('ics-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }

      let errorMsg = 'Speech recognition error: ';
      switch (event.error) {
        case 'no-speech':
          errorMsg = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorMsg = 'Microphone not found. Please grant microphone permission.';
          break;
        case 'not-allowed':
          errorMsg = 'Microphone permission not granted. Please allow access in browser settings.';
          break;
        default:
          errorMsg = 'Speech recognition error: ' + event.error;
      }

      showError(errorMsg);
    };

    recognition.onend = function () {
      log('ICS Widget: Speech recognition ended');
      isRecording = false;
      const micBtn = getElement('ics-mic-btn');
      if (micBtn) {
        micBtn.classList.remove('recording');
        micBtn.setAttribute('title', 'Voice input');
      }
    };
  }

  // Toggle Speech Recognition
  function toggleSpeechRecognition() {
    if (!recognition) {
      showError('Speech recognition is not supported in this browser.');
      return;
    }

    const input = getElement('ics-input');
    if (!input) return;

    if (isRecording) {
      // Stop recording
      recognition.stop();
      isRecording = false;
      const micBtn = getElement('ics-mic-btn');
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
        logErr('ICS Widget: Error starting speech recognition:', error);
        showError('Could not start speech recognition. Please try again.');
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
        price: priceMatch ? priceMatch[1].trim() : 'No price information',
        stock: stockMatch ? stockMatch[1].trim() : 'Stock status unknown',
        description: descMatch ? descMatch[1].trim() : 'No description',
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
    log('[ICS Widget] createProductCard called with product:', JSON.stringify(product, null, 2));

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
    card.className = 'ics-product-card';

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
      <div class="ics-product-image-wrapper">
        <img src="${sanitizeUrl(productImage || fallbackImage)}" alt="${escapeHtml(decodedName)}" class="ics-product-image" onerror="this.src='${fallbackImage}'" loading="lazy">
      </div>
      <div class="ics-product-info">
        <h3 class="ics-product-title">${escapeHtml(displayName)}</h3>
        ${productCategory ? `<div class="ics-product-category">${escapeHtml(productCategory)}</div>` : ''}
        <div class="ics-product-meta">
          <div class="ics-product-price">${escapeHtml(decodedPrice)}</div>
          <div class="ics-product-stock ${isInStock ? 'in-stock' : 'out-of-stock'}">${escapeHtml(stockDisplay)}</div>
        </div>
        <div class="ics-product-actions">
          <button class="ics-product-button" onclick="window.open('${sanitizeUrl(productLink)}', '_blank')" aria-label="View Product">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>
            </svg>
            View Product
          </button>
        </div>
      </div>
    `;

    log('[ICS Widget] ✅ Product card created successfully');
    return card;
  }

  // Parse order information from AI response
  function parseOrders(text) {
    const orders = [];

    log('ICS Widget: parseOrders called with text length:', text?.length || 0);
    log('ICS Widget: Text preview (first 500 chars):', text?.substring(0, 500));

    // Check if text contains order information (multiple formats)
    // Format 1: [ORDERSTART] ... [ORDER_END] (new format)
    // Format 2: === ORDER INFORMATION (Order #XXX) ===
    // Format 3: **Order Number:** #XXX (AI's markdown format)

    // Try ORDERSTART format first (new format)
    const orderStartRegex = /\[ORDERSTART\]\s*([\s\S]*?)\s*\[ORDER_END\]/gi;
    let orderStartMatch;

    log('ICS Widget: Testing ORDERSTART regex...');
    while ((orderStartMatch = orderStartRegex.exec(text)) !== null) {
      const orderBlock = orderStartMatch[1].trim();
      log('ICS Widget: ✅ Found ORDERSTART block, length:', orderBlock.length);
      log('ICS Widget: Order block preview:', orderBlock.substring(0, 200));
      const order = extractOrderDetailsFromOrderStart(orderBlock);
      if (order) {
        log('ICS Widget: ✅ Parsed order from ORDERSTART:', order.number);
        orders.push(order);
      } else {
        log('ICS Widget: ❌ Failed to extract order details from ORDERSTART block');
      }
    }

    if (orders.length === 0) {
      log('ICS Widget: ❌ No ORDERSTART blocks found');
    }

    // Try format 2 (structured format)
    if (orders.length === 0) {
      const orderBlockRegex1 = /=== ORDER INFORMATION \(Order #([^)]+)\) ===([\s\S]*?)(?=== ORDER INFORMATION|=== CUSTOMER ORDERS|=== ORDER TRACKING RULES|$)/gi;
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
      // Look for **Order Number:** pattern
      const orderNumberMatch = text.match(/\*\*Order Number:\*\*\s*#?(\d+)/i);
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
    cleanedText = cleanedText.replace(/\*\*Order Number:\*\*[^\n]*[\s\S]*?(?=\n\n|$)/gi, '').trim();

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
      log('ICS Widget: Items text found, length:', itemsText.length);
      const itemLines = itemsText.split('\n').filter(line => {
        const trimmed = line.trim();
        return trimmed.startsWith('-') || trimmed.match(/^\d+\./) || trimmed.length > 0;
      });

      log('ICS Widget: Found', itemLines.length, 'item lines');

      itemLines.forEach(function (line) {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;

        // Try format 1: - Product Name x1 (0.00 EUR)
        const itemMatch1 = trimmedLine.match(/-\s*(.+?)\s+x(\d+)\s*\(([^)]+)\)/i);
        if (itemMatch1) {
          const itemName = itemMatch1[1].trim();
          const quantity = itemMatch1[2].trim();
          const price = itemMatch1[3].trim();

          log('ICS Widget: ✅ Parsed item (format 1):', itemName, 'x', quantity, price);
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

          log('ICS Widget: ✅ Parsed item (format 2):', itemName, 'x', quantity, totalPrice);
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

          log('ICS Widget: ✅ Parsed item (format 3 - no price):', itemName, 'x', quantity);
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
            log('ICS Widget: ✅ Parsed item (format 4 - name only):', itemName);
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

        log('ICS Widget: ❌ Could not parse item line:', trimmedLine);
      });
    } else {
      log('ICS Widget: ❌ No ITEMS section found in order block');
    }

    log('ICS Widget: Total items parsed:', items.length);

    // Clean tracking and delivery - set to null if "Not available" or similar
    let tracking = trackingMatch ? trackingMatch[1].trim() : null;
    if (tracking && tracking.toLowerCase().includes('not available')) {
      tracking = null;
    }

    let delivery = deliveryMatch ? deliveryMatch[1].trim() : null;
    if (delivery && delivery.toLowerCase().includes('not available')) {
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

          const imageMatch = itemsText.match(new RegExp(escapeRegex(itemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) + '[\\s\\S]*?\\[Product Image:\\s*([^\\]]+)\\]', 'i'));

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
    const statusMatch = orderBlock.match(/\*\*Order Status:\*\*\s*([^\n*]+)/i);
    const dateMatch = orderBlock.match(/\*\*Order Date:\*\*\s*([^\n*]+)/i);
    const totalMatch = orderBlock.match(/\*\*Total Amount:\*\*\s*([^\n*]+)/i);
    const paymentMatch = orderBlock.match(/\*\*Payment Method:\*\*\s*([^\n*]+)/i);
    const trackingMatch = orderBlock.match(/\*\*Tracking Number:\*\*\s*([^\n*]+)/i);
    const deliveryMatch = orderBlock.match(/\*\*Estimated Delivery Date:\*\*\s*([^\n*]+)/i);

    // Extract order items from markdown list format
    const items = [];
    const itemsSectionMatch = orderBlock.match(/\*\*Order Items:\*\*([\s\S]*?)(?=\*\*|$)/i);
    if (itemsSectionMatch) {
      const itemsText = itemsSectionMatch[1];
      // Match markdown list items: * X pcs/piece Product Name - Price
      // Examples: "* 1 pcs Product - Price"
      const itemRegex = /[*•]\s*\*?\*?(\d+)\s*(?:pcs|piece|pieces)\s+([^-]+?)(?:\s*-\s*([^\n*]+))?/gi;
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
    if (statusLower.includes('processing')) {
      statusText = 'Processing';
    } else if (statusLower.includes('completed')) {
      statusText = 'Completed';
    } else if (statusLower.includes('pending')) {
      statusText = 'Pending Payment';
    } else if (statusLower.includes('on-hold')) {
      statusText = 'On Hold';
    } else if (statusLower.includes('cancelled')) {
      statusText = 'Cancelled';
    } else if (statusLower.includes('refunded')) {
      statusText = 'Refunded';
    } else if (statusLower.includes('failed')) {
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
    log('ICS Widget: createOrderCard called with order:', order);
    log('ICS Widget: order.items:', order.items);
    log('ICS Widget: order.items is array?', Array.isArray(order.items));
    log('ICS Widget: order.items length:', order.items?.length || 0);

    const card = document.createElement('div');
    card.className = 'ics-order-card';

    // Decode HTML entities in order data
    const orderNumber = decodeHtmlEntities(String(order.number || ''));
    const orderStatus = decodeHtmlEntities(String(order.status || ''));
    const orderDate = decodeHtmlEntities(String(order.date || ''));
    const orderPayment = decodeHtmlEntities(String(order.payment || ''));
    const orderTotal = decodeHtmlEntities(String(order.total || ''));
    const orderDelivery = decodeHtmlEntities(String(order.delivery || ''));
    const orderTracking = decodeHtmlEntities(String(order.tracking || ''));

    // Status color mapping
    const statusColors = {
      'Processing': 'var(--ics-accent)',
      'Completed': 'var(--ics-accent)',
      'Pending Payment': '#f59e0b',
      'On Hold': '#f59e0b',
      'Cancelled': '#ef4444',
      'Refunded': '#ef4444',
      'Failed': '#ef4444',
      'Unknown': '#6b7280'
    };

    const statusColor = statusColors[orderStatus] || statusColors[order.status] || '#6b7280';

    let itemsHtml = '';
    log('ICS Widget: Checking order.items:', order.items);
    log('ICS Widget: order.items exists?', !!order.items);
    log('ICS Widget: order.items length:', order.items?.length || 0);

    if (order.items && order.items.length > 0) {
      log('ICS Widget: ✅ Items found, creating HTML for', order.items.length, 'items');
      order.items.forEach(function (item, index) {
        log('ICS Widget: Processing item', index, ':', item);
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
          <div class="ics-order-item" data-item-index="${index}">
            <div class="ics-order-item-image-wrapper">
              <img src="${sanitizeUrl(itemImage)}" alt="${escapeHtml(itemName)}" class="ics-order-item-image" onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'120\\' height=\\'120\\'%3E%3Crect fill=\\'%23f3f4f6\\' width=\\'120\\' height=\\'120\\'/%3E%3C/svg%3E'">
              ${itemQuantity && parseInt(itemQuantity) > 1 ? `<div class="ics-order-item-badge">${escapeHtml(itemQuantity)}x</div>` : ''}
            </div>
            <div class="ics-order-item-info">
              <div class="ics-order-item-header">
                <div class="ics-order-item-name">${escapeHtml(itemName)}</div>
                <div class="ics-order-item-price">${escapeHtml(totalPrice)}</div>
              </div>
              ${itemDescription ? `
              <div class="ics-order-item-description">${escapeHtml(itemDescription.length > 120 ? itemDescription.substring(0, 120) + '...' : itemDescription)}</div>
              ` : ''}
              <div class="ics-order-item-details">
                <div class="ics-order-item-detail-row">
                  ${unitPrice ? `
                  <span class="ics-order-item-detail-badge">
                    <span class="ics-order-item-detail-icon">💰</span>
                    <span class="ics-order-item-detail-label">Unit Price:</span>
                    <span class="ics-order-item-detail-value">${escapeHtml(unitPrice)}</span>
                  </span>
                  ` : ''}
                  ${parseInt(itemQuantity) > 1 ? `
                  <span class="ics-order-item-detail-badge">
                    <span class="ics-order-item-detail-icon">📦</span>
                    <span class="ics-order-item-detail-label">Quantity:</span>
                    <span class="ics-order-item-detail-value">${escapeHtml(itemQuantity)}</span>
                  </span>
                  ` : ''}
                </div>
                ${itemSku ? `
                <div class="ics-order-item-detail-row">
                  <span class="ics-order-item-detail-badge">
                    <span class="ics-order-item-detail-icon">🏷️</span>
                    <span class="ics-order-item-detail-label">SKU:</span>
                    <span class="ics-order-item-detail-value">${escapeHtml(itemSku)}</span>
                  </span>
                </div>
                ` : ''}
                ${itemCategory ? `
                <div class="ics-order-item-detail-row">
                  <span class="ics-order-item-detail-badge">
                    <span class="ics-order-item-detail-icon">📂</span>
                    <span class="ics-order-item-detail-label">Category:</span>
                    <span class="ics-order-item-detail-value">${escapeHtml(itemCategory)}</span>
                  </span>
                </div>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      });
      log('ICS Widget: ✅ Items HTML created, length:', itemsHtml.length);
    } else {
      log('ICS Widget: ❌ No items found in order!');
      log('ICS Widget: order object keys:', Object.keys(order));
    }

    log('ICS Widget: Final itemsHtml length:', itemsHtml.length);
    log('ICS Widget: itemsHtml preview:', itemsHtml.substring(0, 200));

    card.innerHTML = `
      <div class="ics-order-header" style="background: ${statusColor};">
        <div class="ics-order-number">Order #${escapeHtml(orderNumber)}</div>
        <div class="ics-order-status">${escapeHtml(orderStatus)}</div>
      </div>
      <div class="ics-order-body">
        ${orderDate ? `
        <div class="ics-order-info-row">
          <span class="ics-order-info-label">📅 Order Date</span>
          <span class="ics-order-info-value">${escapeHtml(orderDate)}</span>
        </div>
        ` : ''}
        ${orderPayment ? `
        <div class="ics-order-info-row">
          <span class="ics-order-info-label">💳 Payment Method</span>
          <span class="ics-order-info-value">${escapeHtml(orderPayment)}</span>
        </div>
        ` : ''}
        ${orderTotal ? `
        <div class="ics-order-info-row">
          <span class="ics-order-info-label">💰 Total Amount</span>
          <span class="ics-order-info-value ics-order-total">${escapeHtml(orderTotal)}</span>
        </div>
        ` : ''}
        ${orderDelivery ? `
        <div class="ics-order-info-row">
          <span class="ics-order-info-label">🚚 Estimated Delivery</span>
          <span class="ics-order-info-value">${escapeHtml(orderDelivery)}</span>
        </div>
        ` : ''}
        ${itemsHtml ? `
        <div class="ics-order-items">
          ${itemsHtml}
        </div>
        ` : ''}
        ${orderTracking ? `
        <div class="ics-order-tracking">
          <div class="ics-order-tracking-label">Tracking Number</div>
          <div class="ics-order-tracking-code">${escapeHtml(orderTracking)}</div>
        </div>
        ` : ''}
      </div>
    `;

    return card;
  }

  function messageInitials(name) {
    const trimmed = String(name || '?').trim();
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (trimmed[0] || '?').toUpperCase();
  }

  function formatMessageTime(value) {
    const date = value ? new Date(value) : new Date();
    if (isNaN(date.getTime())) {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function getMessageAuthor(sender) {
    if (sender === 'user') {
      return (userInfo && userInfo.name) ? userInfo.name : 'You';
    }
    if (sender === 'agent') {
      return 'Team member';
    }
    return (chatbotConfig && chatbotConfig.name) ? chatbotConfig.name : 'AI Assistant';
  }

  function lastThreadMessage(container) {
    let last = container.lastElementChild;
    while (last && (
      last.id === 'ics-typing-indicator' ||
      last.id === 'ics-quick-replies' ||
      last.classList.contains('ics-error') ||
      last.classList.contains('ics-typing')
    )) {
      last = last.previousElementSibling;
    }
    return last;
  }

  function attachSlackShell(messageDiv, sender, contentDiv, messagesContainer, createdAt) {
    // Product/order cards need the full column width and no bubble chrome
    if (contentDiv.querySelector('.ics-products-container')) {
      messageDiv.classList.add('ics-message-with-cards');
      contentDiv.classList.add('ics-message-cards');
    }

    const last = lastThreadMessage(messagesContainer);
    if (last && last.classList.contains('ics-message') && last.classList.contains(sender) && !last.classList.contains('ics-typing')) {
      messageDiv.classList.add('ics-message-compact');
      // The previous bubble is no longer the last of its group: it hands its avatar and meta line down.
      last.classList.add('ics-message-has-next');
    }

    const author = getMessageAuthor(sender);
    const avatar = document.createElement('div');
    avatar.className = 'ics-message-avatar';
    avatar.textContent = messageInitials(author);

    const body = document.createElement('div');
    body.className = 'ics-message-body';

    const meta = document.createElement('div');
    meta.className = 'ics-message-meta';

    const authorEl = document.createElement('span');
    authorEl.className = 'ics-message-author';
    authorEl.textContent = author;

    const timeEl = document.createElement('span');
    timeEl.className = 'ics-message-time';
    timeEl.textContent = formatMessageTime(createdAt);

    if (sender === 'bot') {
      // Visitors are always told when they are talking to the AI.
      const aiTag = document.createElement('span');
      aiTag.className = 'ics-ai-tag';
      aiTag.textContent = 'AI';
      aiTag.title = 'Answer written by an AI assistant';
      meta.appendChild(aiTag);
    }
    meta.appendChild(authorEl);
    meta.appendChild(timeEl);
    body.appendChild(contentDiv);
    body.appendChild(meta);

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(body);
  }

  // Add message with structured data (products/orders from JSON, not parsed from markdown)
  // target: where to paint the bubble (the live container, or a fragment while
  // a transcript is being built). Lets the store own rendering.
  function addMessageWithStructuredData(text, sender, fileUrl, fileName, fileType, messageId, products, orders, createdAt, target) {
    const messagesContainer = target || getElement('ics-messages');
    if (!messagesContainer) return null;

    const messageDiv = document.createElement('div');
    messageDiv.className = 'ics-message ' + sender;

    // Add message ID to prevent duplicates
    if (messageId) {
      messageDiv.setAttribute('data-message-id', messageId);
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'ics-message-content';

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
      log('ICS Widget: Rendering', orders.length, 'order cards');
      const ordersContainer = document.createElement('div');
      ordersContainer.className = 'ics-products-container';
      ordersContainer.style.marginTop = '12px';

      orders.forEach(function (order) {
        log('ICS Widget: Creating order card for order:', order.number);
        const card = createOrderCard(order);
        if (card) {
          ordersContainer.appendChild(card);
        } else {
          logErr('ICS Widget: Failed to create order card for order:', order);
        }
      });

      contentDiv.appendChild(ordersContainer);
      log('ICS Widget: ✅ Order cards added to DOM');
    } else {
      log('ICS Widget: No orders to render, orders:', orders);
    }

    // Add product cards if products provided
    if (products && products.length > 0) {
      log('========================================');
      log('[ICS Widget] 🎨 RENDERING PRODUCT CARDS');
      log('[ICS Widget] Products count:', products.length);
      log('[ICS Widget] Products array:', JSON.stringify(products, null, 2));
      log('========================================');

      // Limit to 5 products max (2-5 range)
      const limitedProducts = products.slice(0, 5);
      log('[ICS Widget] Limited to', limitedProducts.length, 'products for display');

      const productsContainer = document.createElement('div');
      productsContainer.className = 'ics-products-container';
      productsContainer.style.marginTop = '12px';

      limitedProducts.forEach(function (product, index) {
        log(`[ICS Widget] Creating product card ${index + 1}/${limitedProducts.length}`);
        log(`[ICS Widget] Product data:`, JSON.stringify(product, null, 2));

        const card = createProductCard(product);
        if (card) {
          productsContainer.appendChild(card);
          log(`[ICS Widget] ✅ Product card ${index + 1} added to DOM`);
        } else {
          logErr(`[ICS Widget] ❌ Failed to create product card ${index + 1}:`, product);
        }
      });

      contentDiv.appendChild(productsContainer);
      log('[ICS Widget] ✅ All product cards added to DOM');
    } else {
      log('[ICS Widget] No products to render, products:', products);
    }

    // Add file if exists (http(s) or same-origin paths only)
    if (fileUrl && !/^(https?:\/\/|\/(?!\/))/i.test(String(fileUrl))) fileUrl = null;
    if (fileUrl) {
      if (fileType && fileType.startsWith('image/')) {
        // Show image
        const img = document.createElement('img');
        img.src = fileUrl;
        img.className = 'ics-message-image';
        img.alt = fileName || 'Image';
        img.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(img);
      } else {
        // Show file link
        const fileDiv = document.createElement('div');
        fileDiv.className = 'ics-message-file';
        // Use escapeHtml to prevent XSS attacks
        fileDiv.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg><span>' + escapeHtml(fileName || 'File') + '</span>';
        fileDiv.style.cursor = 'pointer';
        fileDiv.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(fileDiv);
      }
    }

    attachSlackShell(messageDiv, sender, contentDiv, messagesContainer, createdAt);
    messagesContainer.appendChild(messageDiv);

    if (!store.batch && messagesContainer === getElement('ics-messages')) {
      scrollToBottom(messagesContainer);
    }

    return messageDiv;
  }

  // Add message to UI
  function addMessage(text, sender, fileUrl, fileName, fileType, messageId, createdAt, target) {
    const messagesContainer = target || getElement('ics-messages');
    if (!messagesContainer) return null;

    const messageDiv = document.createElement('div');
    messageDiv.className = 'ics-message ' + sender;

    // Add message ID to prevent duplicates
    if (messageId) {
      messageDiv.setAttribute('data-message-id', messageId);
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'ics-message-content';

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
        log('ICS Widget: Parsed orders from ORDERSTART in addMessage:', orders.length);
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
              log('ICS Widget: Parsed products from JSON in addMessage:', products.length);
            }
            if (parsed.orders && Array.isArray(parsed.orders)) {
              orders = parsed.orders;
              log('ICS Widget: Parsed orders from JSON in addMessage:', orders.length);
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
                log('ICS Widget: Parsed products from JSON object in addMessage:', products.length);
              }
              if (parsed.orders && Array.isArray(parsed.orders)) {
                orders = parsed.orders;
                log('ICS Widget: Parsed orders from JSON object in addMessage:', orders.length);
              }
              // Remove JSON object from text
              displayText = text.replace(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
              displayText = displayText.replace(/\{\s*"orders"\s*:\s*\[[\s\S]*?\]\s*\}/gi, '').trim();
            }
          }
        } catch (parseError) {
          log('ICS Widget: Failed to parse JSON in addMessage, trying markdown format:', parseError);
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
      ordersContainer.className = 'ics-products-container';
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
      productsContainer.className = 'ics-products-container';

      products.forEach(function (product) {
        const card = createProductCard(product);
        productsContainer.appendChild(card);
      });

      contentDiv.appendChild(productsContainer);
    }

    // Add file if exists (http(s) or same-origin paths only)
    if (fileUrl && !/^(https?:\/\/|\/(?!\/))/i.test(String(fileUrl))) fileUrl = null;
    if (fileUrl) {
      if (fileType && fileType.startsWith('image/')) {
        // Show image
        const img = document.createElement('img');
        img.src = fileUrl;
        img.className = 'ics-message-image';
        img.alt = fileName || 'Image';
        img.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(img);
      } else {
        // Show file link
        const fileDiv = document.createElement('div');
        fileDiv.className = 'ics-message-file';
        // Use escapeHtml to prevent XSS attacks
        fileDiv.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg><span>' + escapeHtml(fileName || 'File') + '</span>';
        fileDiv.style.cursor = 'pointer';
        fileDiv.onclick = function () {
          window.open(fileUrl, '_blank');
        };
        contentDiv.appendChild(fileDiv);
      }
    }

    attachSlackShell(messageDiv, sender, contentDiv, messagesContainer, createdAt);
    messagesContainer.appendChild(messageDiv);

    if (sender === 'bot' && !store.batch && messagesContainer === getElement('ics-messages')) {
      scrollToBottom(messagesContainer);
    }

    return messageDiv;
  }

  function replyTextOnly(text) {
    const source = String(text || '');
    const at = source.indexOf('[[options]]');
    return at >= 0 ? source.slice(0, at).replace(/\s+$/, '') : source;
  }

  function attachReplyOptions(messageId, suggestions) {
    if (!messageId || !suggestions || !suggestions.length) return;
    const node = messageNode(messageId);
    if (!node || node.querySelector('.ics-reply-options')) return;
    const bar = document.createElement('div');
    bar.className = 'ics-reply-options';
    suggestions.slice(0, 3).forEach(function (label) {
      const text = String(label || '').trim();
      if (!text) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ics-quick-reply-btn';
      button.textContent = text;
      button.addEventListener('click', function () {
        if (bar.getAttribute('data-used') === '1') return;
        bar.setAttribute('data-used', '1');
        bar.remove();
        sendMessage(text);
      });
      bar.appendChild(button);
    });
    if (!bar.childNodes.length) return;
    const body = node.querySelector('.ics-message-body') || node;
    body.appendChild(bar);
    const container = messagesEl();
    if (container) scrollToBottom(container, false);
  }

  // Show typing indicator
  function showTyping() {
    const messagesContainer = getElement('ics-messages');
    if (!messagesContainer) return;

    // One indicator at a time: callers can overlap (save, then AI request).
    if (getElement('ics-typing-indicator')) {
      messagesContainer.appendChild(getElement('ics-typing-indicator'));
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
      return;
    }

    const botName = getMessageAuthor('bot');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'ics-typing active';
    typingDiv.id = 'ics-typing-indicator';
    typingDiv.innerHTML = '<div class="ics-message-avatar">' + escapeHtml(messageInitials(botName)) + '</div>' +
      '<div class="ics-message-body">' +
        '<div class="ics-message-meta"><span class="ics-message-author">' + escapeHtml(botName) + '</span></div>' +
        '<div class="ics-typing-dots"><div class="ics-typing-dot"></div><div class="ics-typing-dot"></div><div class="ics-typing-dot"></div></div>' +
      '</div>';
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Hide typing indicator
  function hideTyping() {
    const root = shadowRoot || window['document'];
    const indicators = root.querySelectorAll('#ics-typing-indicator, .ics-typing');
    for (let i = 0; i < indicators.length; i++) indicators[i].remove();
  }

  // Show error message
  function showSendFailure(message, localId) {
    showError('Failed to send message. Please try again.');
    const container = getElement('ics-messages');
    if (!container) return;
    const banners = container.querySelectorAll('.ics-error');
    const banner = banners[banners.length - 1];
    if (!banner) return;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry';
    retry.style.marginLeft = '8px';
    retry.style.fontWeight = '600';
    retry.style.textDecoration = 'underline';
    retry.addEventListener('click', function () {
      banner.remove();
      saveMessageRow({ content: message, sender: 'USER' }, localId)
        .then(function () {
          if (conversationState && conversationState.aiEnabled === false) return null;
          return requestAiReply({ message: message });
        })
        .catch(function (err) {
          logErr('Retry failed:', err);
          showSendFailure(message, localId);
        });
    });
    banner.appendChild(retry);
  }

  function showError(message) {
    const messagesContainer = getElement('ics-messages');
    if (!messagesContainer) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'ics-error';
    errorDiv.textContent = message;
    messagesContainer.appendChild(errorDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // Initialize rating system
  function initializeRatingSystem() {
    const ratingStars = getElement('ics-rating-stars');
    if (!ratingStars) return;

    let selectedRating = 0;

    // Create 5 stars
    for (let i = 1; i <= 5; i++) {
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = 'ics-star-btn';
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
    const ratingStars = getElement('ics-rating-stars');
    if (!ratingStars) return;

    const stars = ratingStars.querySelectorAll('button');
    stars.forEach(function (star) {
      star.classList.toggle('is-on', parseInt(star.getAttribute('data-rating')) <= rating);
    });
  }

  // Submit rating to API
  function submitRating(rating) {
    if (!conversationId) {
      logErr('ICS Widget: No conversation ID for rating');
      return;
    }

    fetch(apiUrl + '/api/conversations/' + conversationId + '/widget', {
      method: 'PATCH',
      headers: visitorHeaders(),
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
        log('ICS Widget: Rating submitted:', rating);
        if (conversationState) conversationState.rating = rating;
        // Disable rating after submission
        const ratingStars = getElement('ics-rating-stars');
        if (ratingStars) {
          const stars = ratingStars.querySelectorAll('button');
          stars.forEach(function (star) {
            star.disabled = true;
          });
        }

        // Hide rating section and show thank you message
        const ratingSection = getElement('ics-rating-section');
        const thankYou = getElement('ics-thank-you');
        if (ratingSection) ratingSection.style.display = 'none';
        if (thankYou) thankYou.style.display = 'block';
      })
      .catch(function (error) {
        logErr('ICS Widget: Failed to submit rating:', error);
      });
  }

  // ---------------------------------------------------------------------------
  // Ending and continuing a conversation
  //
  // Visitors are asked whether to end a conversation when they leave it (back to
  // the list, or closing the panel) — but only if they actually wrote in it.
  // Ended conversations stay in Recent and can be continued from there.
  // ---------------------------------------------------------------------------

  let pendingExit = null;

  function visitorHasWritten() {
    return store.order.some(function (id) {
      const row = store.byId[id];
      return row && row.sender === 'USER';
    });
  }

  function shouldOfferToEnd() {
    return currentView === 'chat' &&
      Boolean(conversationId) &&
      store.conversationId === conversationId &&
      !isConversationClosed() &&
      visitorHasWritten();
  }

  function askToEndThen(action) {
    if (!shouldOfferToEnd()) {
      action();
      return;
    }
    pendingExit = action;
    closeMenu();
    const prompt = getElement('ics-end-prompt');
    if (prompt) prompt.classList.add('open');
    const keep = getElement('ics-end-keep');
    if (keep) keep.focus();
  }

  function closeEndPrompt() {
    const prompt = getElement('ics-end-prompt');
    if (prompt) prompt.classList.remove('open');
    const confirmBtn = getElement('ics-end-confirm');
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'End conversation';
    }
  }

  function setupEndPrompt() {
    const prompt = getElement('ics-end-prompt');
    const confirmBtn = getElement('ics-end-confirm');
    const keepBtn = getElement('ics-end-keep');
    const cancelBtn = getElement('ics-end-cancel');
    const continueBtn = getElement('ics-continue-btn');

    if (confirmBtn) {
      confirmBtn.addEventListener('click', function () {
        const action = pendingExit;
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Ending…';
        endConversation().then(function (ended) {
          closeEndPrompt();
          pendingExit = null;
          if (ended && action) action();
        });
      });
    }
    if (keepBtn) {
      keepBtn.addEventListener('click', function () {
        const action = pendingExit;
        pendingExit = null;
        closeEndPrompt();
        if (action) action();
      });
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        pendingExit = null;
        closeEndPrompt();
      });
    }
    if (prompt) {
      // Clicking the dimmed area or pressing Escape means "stay here".
      prompt.addEventListener('click', function (e) {
        if (e.target === prompt) {
          pendingExit = null;
          closeEndPrompt();
        }
      });
      prompt.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          pendingExit = null;
          closeEndPrompt();
        }
      });
    }
    if (continueBtn) continueBtn.addEventListener('click', reopenConversation);
  }

  function patchConversationStatus(status) {
    return fetch(apiUrl + '/api/conversations/' + conversationId + '/widget', {
      method: 'PATCH',
      headers: visitorHeaders(),
      mode: 'cors',
      credentials: 'omit',
      body: JSON.stringify({ status: status })
    }).then(function (response) {
      if (response.ok) return response.json();
      return response.json().catch(function () { return {}; }).then(function (data) {
        const error = new Error(data.error || 'Request failed (HTTP ' + response.status + ')');
        error.status = response.status;
        throw error;
      });
    });
  }

  // Resolves true when the conversation was ended.
  function endConversation() {
    if (!conversationId) return Promise.resolve(false);
    return patchConversationStatus('CLOSED')
      .then(function (data) {
        const rating = data && data.conversation ? data.conversation.rating || null : null;
        conversationState = { id: conversationId, status: 'CLOSED', rating: rating };
        updateConversationInList({
          id: conversationId,
          status: 'CLOSED',
          updatedAt: (data && data.conversation && data.conversation.updatedAt) || new Date().toISOString()
        });
        applyClosedConversationUi();
        return true;
      })
      .catch(function (error) {
        logErr('ICS Widget: Failed to end conversation:', error);
        showError('We could not end the conversation. Please try again.');
        return false;
      });
  }

  // Continue an ended conversation: reopen it and turn the composer back on.
  function reopenConversation() {
    if (!conversationId) return;
    const continueBtn = getElement('ics-continue-btn');
    if (continueBtn) {
      continueBtn.disabled = true;
      continueBtn.textContent = 'Reopening…';
    }
    patchConversationStatus('OPEN')
      .catch(function (error) {
        // Already open on the server (e.g. reopened in another tab) is fine.
        if (error && error.status === 409) return null;
        throw error;
      })
      .then(function () {
        conversationState = Object.assign({}, conversationState || {}, { id: conversationId, status: 'OPEN' });
        updateConversationInList({ id: conversationId, status: 'OPEN', updatedAt: new Date().toISOString() });
        hideRatingFooter();
        const inputArea = getElement('ics-input-area');
        if (inputArea) inputArea.style.display = 'flex';
        updateInputState();
        followConversation();
        const input = getElement('ics-input');
        if (input && isOpen) input.focus();
        if (currentView === 'list') renderConversationsList();
      })
      .catch(function (error) {
        logErr('ICS Widget: Failed to reopen conversation:', error);
        showError('We could not reopen this conversation. Please try again.');
      })
      .then(function () {
        if (continueBtn) {
          continueBtn.disabled = false;
          continueBtn.textContent = 'Continue conversation';
        }
      });
  }

  function showCloseButton() {
    const sendBtn = getElement('ics-send-btn');
    const userForm = getElement('ics-user-form');

    // Enable send button if user form is hidden and conversation is open
    if (sendBtn && (!userForm || userForm.style.display === 'none')) {
      sendBtn.disabled = false;
    }
  }

  // Hide close button (now send button, so always visible but can be disabled)
  function hideCloseButton() {
    const sendBtn = getElement('ics-send-btn');
    if (sendBtn) {
      // Keep button visible but disabled when conversation is closed
      sendBtn.disabled = true;
    }
  }

  // Show footer (rating) when conversation is closed
  function showRatingFooter() {
    const footer = getElement('ics-footer');
    const ratingSection = getElement('ics-rating-section');

    if (footer) {
      footer.style.display = 'block';
    }
    if (ratingSection) {
      ratingSection.style.display = 'block';
    }
  }

  // Hide rating footer
  function hideRatingFooter() {
    const footer = getElement('ics-footer');
    const ratingSection = getElement('ics-rating-section');
    const thankYou = getElement('ics-thank-you');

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
    const ratingStars = getElement('ics-rating-stars');
    if (!ratingStars) return;

    const stars = ratingStars.querySelectorAll('button');
    stars.forEach(function (star) {
      star.disabled = false;
      star.classList.remove('is-on');
    });

    // Show rating section
    const ratingSection = getElement('ics-rating-section');
    if (ratingSection) {
      ratingSection.style.display = 'block';
    }

    // Hide thank you message
    const thankYou = getElement('ics-thank-you');
    if (thankYou) {
      thankYou.style.display = 'none';
    }
  }

  // Show thank you message (when rating already given)
  function showThankYouMessage() {
    const footer = getElement('ics-footer');
    const ratingSection = getElement('ics-rating-section');
    const thankYou = getElement('ics-thank-you');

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

  // ---------------------------------------------------------------------------
  // Conversation start
  //
  // Opening a chat used to cost four sequential round trips (create, status,
  // transcript, then the first poll tick) and the visitor watched an empty
  // panel until all of them landed. Now the chat view paints straight away,
  // one POST creates the conversation, and because the transcript response
  // carries the conversation status, resuming costs a single request.
  // ---------------------------------------------------------------------------

  // Memoised create call: toggling the panel or a double submit can't mint a
  // second conversation while the first request is still in flight.
  let startPromise = null;

  function welcomeText(data) {
    // The server stores the greeting and returns its exact text; use it verbatim so the
    // local bubble is matched to the stored message (no duplicate after the first sync).
    if (data && typeof data.welcomeText === 'string' && data.welcomeText) return data.welcomeText;
    const text = (data && data.welcomeMessage) ||
      (chatbotConfig && chatbotConfig.welcomeMessage) ||
      'Hello! How can I help you?';
    const name = userInfo && userInfo.name ? userInfo.name : '';
    return name ? 'Hello ' + name + '! ' + text : text;
  }

  // Placeholder shown while the conversation id is still being minted. It is a
  // plain node rather than a store row: nothing may dedupe against it.
  function showConnectingState() {
    const container = messagesEl();
    if (!container) return;
    clearTranscript();
    const notice = document.createElement('div');
    notice.className = 'ics-message bot';
    notice.setAttribute('data-connecting', '1');
    const content = document.createElement('div');
    content.className = 'ics-message-content';
    content.textContent = 'Connecting…';
    notice.appendChild(content);
    container.appendChild(notice);
  }

  function clearConnectingState() {
    const container = messagesEl();
    if (!container) return;
    const notice = container.querySelector('[data-connecting]');
    if (notice && notice.parentNode) notice.parentNode.removeChild(notice);
  }

  function createConversation() {
    showConnectingState();
    // If the visitor resets or switches conversations while this POST is in
    // flight, the transcript generation changes and the response is dropped —
    // otherwise a stale create would re-assign conversationId and start polling
    // a conversation the visitor has already abandoned.
    const generation = store.generation;

    return fetch(apiUrl + '/api/conversations?chatbotId=' + encodeURIComponent(chatbotId), {
      method: 'POST',
      headers: visitorHeaders(),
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
        if (!response.ok) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            throw new Error(data.error || 'Could not start the conversation (HTTP ' + response.status + ')');
          });
        }
        return response.json();
      })
      .then(function (data) {
        if (generation !== store.generation) {
          clearConnectingState();
          return null;
        }
        clearConnectingState();

        conversationState = { id: data.id, status: data.status || 'OPEN', rating: data.rating || null };
        conversationId = data.id;
        rememberVisitorToken(conversationId, data.visitorToken);
        localStorage.setItem('ics_conversation_' + chatbotId, conversationId);

        updateConversationInList({
          id: data.id,
          status: conversationState.status,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          lastMessage: null
        });

        addLocalMessage(welcomeText(data), 'BOT');
        store.conversationId = conversationId;

        return followConversation();
      });
  }

  // Single entry point for "make sure we have a conversation". Resolves with
  // the conversation id, or rejects if the server refused to start one.
  function openConversation() {
    if (conversationId) return Promise.resolve(conversationId);
    if (!startPromise) {
      startPromise = createConversation()
        .then(function (id) { startPromise = null; return id; })
        .catch(function (error) {
          startPromise = null;
          logErr('Failed to create conversation:', error);
          clearConnectingState();
          showError('We couldn\'t start the chat. Please check your connection and try again.');
          throw error;
        });
    }
    return startPromise;
  }

  // Reuse a conversation the visitor already has. One request: the transcript
  // response includes the status, so there is no separate status round trip.
  function resumeConversation() {
    return fetchTranscript().then(followConversation);
  }

  // Start tracking the conversation that is currently painted.
  function followConversation() {
    if (isConversationClosed()) {
      applyClosedConversationUi();
      return conversationId;
    }
    startHeartbeat();
    startMessagePolling();
    showCloseButton();
    hideRatingFooter();
    return conversationId;
  }

  // Called when the transcript poll reports a status change, or when a
  // conversation is opened that an agent has already closed.
  function applyClosedConversationUi() {
    stopMessagePolling();
    stopHeartbeat();

    const inputArea = getElement('ics-input-area');
    if (inputArea) inputArea.style.display = 'none';

    const input = getElement('ics-input');
    const sendBtn = getElement('ics-send-btn');
    if (input) {
      input.disabled = true;
      input.placeholder = 'This conversation is closed.';
    }
    if (sendBtn) sendBtn.disabled = true;

    hideCloseButton();
    showRatingOrThanks();
  }

  // The rating lives on the conversation row the transcript already returned,
  // so this needs no extra request.
  function showRatingOrThanks() {
    if (!conversationId) return;
    if (conversationState && conversationState.rating) {
      showThankYouMessage();
    } else {
      showRatingFooter();
      resetRatingStars();
    }
  }

  // Load cart on widget initialization

  // Initialize widget when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createWidget);
  } else {
    createWidget();
  }

  log('ICS Widget: Script loaded successfully');
})();
