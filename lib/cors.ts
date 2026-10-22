import { NextRequest, NextResponse } from 'next/server';
import { prisma } from './prisma';

/**
 * Manage CORS check from environment variable
 * Allow all origins if DISABLE_CORS_CHECK=true
 * Use a function to read at runtime
 */
function isCorsDisabled(): boolean {
  // Never honoured in production, where it would let any site drive widget APIs.
  if (process.env.NODE_ENV === 'production') return false;
  const value = process.env.DISABLE_CORS_CHECK;
  const disabled = value === 'true' || value === '1' || value === 'yes';
  
  // Debug log (can be removed in production)
  if (process.env.NODE_ENV === 'development' && disabled) {
    console.log('[CORS] DISABLE_CORS_CHECK is enabled, allowing all origins');
  }
  
  return disabled;
}

/**
 * Wildcard CORS removed - only returns method and headers
 * Origin check should be done dynamically
 * If DISABLE_CORS_CHECK=true, allow all origins
 */
export function corsHeaders() {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Visitor-Token, X-Ticket-Access',
    'Access-Control-Max-Age': '86400', // 24 hour preflight cache
  };

  // If CORS check is disabled, allow all origins
  if (isCorsDisabled()) {
    headers['Access-Control-Allow-Origin'] = '*';
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

/** Chatbot fields needed to decide whether a request origin may be echoed back. */
interface ChatbotOriginRecord {
  websiteUrl?: string | null;
  domains?: string[] | null;
}

/**
 * Hosts a chatbot is allowed to run on: its primary site, extra configured
 * domains and the app origin (for the dashboard preview). Mirrors the rules in
 * lib/widget-security.ts so the CORS decision and the authorization decision
 * can never disagree.
 */
function allowedHosts(chatbot: ChatbotOriginRecord | null): Set<string> {
  const hosts = new Set<string>();
  if (!chatbot) return hosts;

  const rememberHost = (value?: string | null) => {
    if (!value) return;
    try {
      const raw = value.startsWith('http://') || value.startsWith('https://')
        ? value
        : `https://${value}`;
      hosts.add(new URL(raw).hostname.replace(/^www\./, '').toLowerCase());
    } catch {
      // ignore malformed domain entries
    }
  };

  rememberHost(chatbot.websiteUrl);
  rememberHost(process.env.NEXT_PUBLIC_APP_URL);
  for (const domain of chatbot.domains || []) rememberHost(domain);

  return hosts;
}

function baseCorsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Visitor-Token, X-Ticket-Access',
    'Access-Control-Max-Age': '86400', // 24 hour preflight cache
  };
}

function allowCorsOrigin(headers: Record<string, string>, request: NextRequest, chatbot: ChatbotOriginRecord | null) {
  if (isCorsDisabled()) {
    const origin = request.headers.get('origin');
    headers['Access-Control-Allow-Origin'] = origin || '*';
    headers['Access-Control-Allow-Credentials'] = 'true';
    return headers;
  }

  const origin = request.headers.get('origin');
  if (!origin) return headers;

  const hosts = allowedHosts(chatbot);
  let originHost: string;
  try {
    originHost = new URL(origin).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return headers;
  }

  // No configured hosts means nothing to validate against; stay closed rather
  // than widening to wildcard.
  if (hosts.size === 0) return headers;

  if (hosts.has(originHost)) {
    // No Access-Control-Allow-Credentials: the widget sends credentials: 'omit'
    // and every credentialed call in the app is same-origin, so echoing an
    // configured domain back must not let it ride on a cookie.
    headers['Access-Control-Allow-Origin'] = origin;
  }
  // Unmatched origins get no CORS header, so the browser blocks the response.

  return headers;
}

/**
 * Get websiteUrl from chatbot ID and check origin
 * If matched, add origin to CORS header; if not, don't add
 * If DISABLE_CORS_CHECK=true, allow all origins
 */
export async function getCorsHeadersForChatbot(
  request: NextRequest,
  chatbotId: string
): Promise<Record<string, string>> {
  const headers = baseCorsHeaders();

  // If CORS check is disabled, allow all origins
  if (isCorsDisabled()) {
    return allowCorsOrigin(headers, request, null);
  }

  try {
    // Find chatbot and get websiteUrl
    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { websiteUrl: true, domains: true },
    });

    return allowCorsOrigin(headers, request, chatbot);
  } catch (error) {
    console.error('CORS header generation error:', error);
    // Don't add CORS headers on error
    return headers;
  }
}

/**
 * Same decision as getCorsHeadersForChatbot, but for callers that already
 * loaded the chatbot record (e.g. widget security validation). Avoids a second
 * database round trip per widget request.
 */
export function getCorsHeadersForKnownChatbot(
  request: NextRequest,
  chatbot: ChatbotOriginRecord | null
): Record<string, string> {
  return allowCorsOrigin(baseCorsHeaders(), request, chatbot);
}

export function handleCors(response: NextResponse, request?: NextRequest) {
  const headers = corsHeaders();
  
  // If CORS check is disabled, add origin
  if (isCorsDisabled()) {
    if (request) {
      const origin = request.headers.get('origin');
      if (origin) {
        headers['Access-Control-Allow-Origin'] = origin;
      } else {
        headers['Access-Control-Allow-Origin'] = '*';
      }
    } else {
      headers['Access-Control-Allow-Origin'] = '*';
    }
  }
  
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

/**
 * Add dynamic CORS headers with chatbot ID
 */
export async function handleCorsWithChatbot(
  response: NextResponse,
  request: NextRequest,
  chatbotId: string
): Promise<NextResponse> {
  const headers = await getCorsHeadersForChatbot(request, chatbotId);
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

export function handleOptions() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders(),
  });
}

/**
 * CORS for callers that already hold the chatbot record, so a widget request
 * validated by lib/widget-security.ts costs one chatbot query instead of two.
 */
export function handleCorsWithKnownChatbot(
  response: NextResponse,
  request: NextRequest,
  chatbot: ChatbotOriginRecord | null
): NextResponse {
  const headers = getCorsHeadersForKnownChatbot(request, chatbot);
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

export function handleOptionsWithKnownChatbot(
  request: NextRequest,
  chatbot: ChatbotOriginRecord | null
): NextResponse {
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeadersForKnownChatbot(request, chatbot),
  });
}

/**
 * Dynamic OPTIONS handler with chatbot ID
 */
export async function handleOptionsWithChatbot(
  request: NextRequest,
  chatbotId: string
): Promise<NextResponse> {
  const headers = await getCorsHeadersForChatbot(request, chatbotId);
  return new NextResponse(null, {
    status: 200,
    headers,
  });
}













