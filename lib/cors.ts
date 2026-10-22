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
  };

  // If CORS check is disabled, allow all origins
  if (isCorsDisabled()) {
    headers['Access-Control-Allow-Origin'] = '*';
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

/** Compare origin with websiteUrl */
function isOriginAllowed(origin: string | null, websiteUrl: string | null): boolean {
  if (!origin || !websiteUrl) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    let websiteUrlObj: URL;

    // Use directly if websiteUrl has protocol
    if (websiteUrl.startsWith('http://') || websiteUrl.startsWith('https://')) {
      websiteUrlObj = new URL(websiteUrl);
    } else {
      // Add https if no protocol
      websiteUrlObj = new URL(`https://${websiteUrl}`);
    }

    // Hostname comparison (removing www. prefix)
    const originHostname = originUrl.hostname.replace(/^www\./, '');
    const websiteHostname = websiteUrlObj.hostname.replace(/^www\./, '');

    return originHostname === websiteHostname;
  } catch {
    return false;
  }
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
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Visitor-Token, X-Ticket-Access',
    'Access-Control-Max-Age': '86400', // 24 hour preflight cache
  };

  // If CORS check is disabled, allow all origins
  if (isCorsDisabled()) {
    const origin = request.headers.get('origin');
    if (origin) {
      headers['Access-Control-Allow-Origin'] = origin;
    } else {
      headers['Access-Control-Allow-Origin'] = '*';
    }
    headers['Access-Control-Allow-Credentials'] = 'true';
    if (process.env.NODE_ENV === 'development') {
      console.log('[CORS] CORS check disabled, allowing origin:', origin || '*');
    }
    return headers;
  }

  try {
    // Find chatbot and get websiteUrl
    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { websiteUrl: true },
    });

    if (!chatbot || !chatbot.websiteUrl) {
      // Don't add CORS header if no websiteUrl (security)
      return headers;
    }

    // Get origin from request
    const origin = request.headers.get('origin');

    // Compare origin with websiteUrl
    if (isOriginAllowed(origin, chatbot.websiteUrl)) {
      // Add origin to CORS header if matched
      headers['Access-Control-Allow-Origin'] = origin!;
      headers['Access-Control-Allow-Credentials'] = 'true';
    }
    // Don't add CORS header if not matched (security)

    return headers;
  } catch (error) {
    console.error('CORS header generation error:', error);
    // Don't add CORS headers on error
    return headers;
  }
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













