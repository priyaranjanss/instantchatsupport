import { NextRequest, NextResponse } from 'next/server';
import { prisma } from './prisma';

/**
 * CORS kontrolünü environment variable'dan yönet
 * DISABLE_CORS_CHECK=true ise tüm origin'lere izin ver
 * Runtime'da okumak için fonksiyon kullanıyoruz
 */
function isCorsDisabled(): boolean {
  // Runtime'da environment variable'ı oku
  const value = process.env.DISABLE_CORS_CHECK;
  const disabled = value === 'true' || value === '1' || value === 'yes';
  
  // Debug log (production'da kaldırılabilir)
  if (process.env.NODE_ENV === 'development' && disabled) {
    console.log('[CORS] DISABLE_CORS_CHECK is enabled, allowing all origins');
  }
  
  return disabled;
}

/**
 * Wildcard CORS kaldırıldı - sadece method ve header'ları döndürür
 * Origin kontrolü dinamik olarak yapılmalı
 * Eğer DISABLE_CORS_CHECK=true ise, tüm origin'lere izin ver
 */
export function corsHeaders() {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  // Eğer CORS kontrolü devre dışıysa, tüm origin'lere izin ver
  if (isCorsDisabled()) {
    headers['Access-Control-Allow-Origin'] = '*';
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

/**
 * Origin ile websiteUrl'i karşılaştırır
 */
function isOriginAllowed(origin: string | null, websiteUrl: string | null): boolean {
  if (!origin || !websiteUrl) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    let websiteUrlObj: URL;

    // websiteUrl'de protocol varsa direkt kullan
    if (websiteUrl.startsWith('http://') || websiteUrl.startsWith('https://')) {
      websiteUrlObj = new URL(websiteUrl);
    } else {
      // Protocol yoksa https ekle
      websiteUrlObj = new URL(`https://${websiteUrl}`);
    }

    // Hostname karşılaştırması (www. önekini kaldırarak)
    const originHostname = originUrl.hostname.replace(/^www\./, '');
    const websiteHostname = websiteUrlObj.hostname.replace(/^www\./, '');

    return originHostname === websiteHostname;
  } catch {
    return false;
  }
}

/**
 * Chatbot ID'den websiteUrl'i çekip origin kontrolü yapar
 * Eşleşiyorsa origin'i CORS header'ına ekler, eşleşmiyorsa eklemez
 * Eğer DISABLE_CORS_CHECK=true ise, tüm origin'lere izin ver
 */
export async function getCorsHeadersForChatbot(
  request: NextRequest,
  chatbotId: string
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400', // 24 saat preflight cache
  };

  // Eğer CORS kontrolü devre dışıysa, tüm origin'lere izin ver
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
    // Chatbot'u bul ve websiteUrl'i al
    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { websiteUrl: true },
    });

    if (!chatbot || !chatbot.websiteUrl) {
      // websiteUrl yoksa CORS header'ı ekleme (güvenlik)
      return headers;
    }

    // Request'ten origin'i al
    const origin = request.headers.get('origin');

    // Origin ile websiteUrl'i karşılaştır
    if (isOriginAllowed(origin, chatbot.websiteUrl)) {
      // Eşleşiyorsa origin'i CORS header'ına ekle
      headers['Access-Control-Allow-Origin'] = origin!;
      headers['Access-Control-Allow-Credentials'] = 'true';
    }
    // Eşleşmiyorsa CORS header'ı ekleme (güvenlik)

    return headers;
  } catch (error) {
    console.error('CORS header generation error:', error);
    // Hata durumunda CORS header'ı ekleme
    return headers;
  }
}

export function handleCors(response: NextResponse, request?: NextRequest) {
  const headers = corsHeaders();
  
  // Eğer CORS kontrolü devre dışıysa, origin'i ekle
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
 * Chatbot ID ile dinamik CORS header'ları ekler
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
 * Chatbot ID ile dinamik OPTIONS handler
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













