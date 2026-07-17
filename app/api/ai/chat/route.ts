import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import { handleOptions, handleCors, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { checkMessageLimit, checkAiResponseLimit } from "@/lib/subscription";
import { getChatbotProducts, searchOrdersByEmail, getOrderByNumber, formatOrderForAI } from "@/lib/store-catalog";
import { areStoreIntegrationsEnabled } from "@/lib/feature-flags";
// @ts-ignore - pdf-parse doesn't have type definitions
import pdfParse from "pdf-parse";
import { readFile } from "fs/promises";
import path from "path";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Helper function to get language name
function getLanguageName(code: string): string {
  const languages: Record<string, string> = {
    en: 'English',
    tr: 'Turkish (Türkçe)',
    es: 'Spanish (Español)',
    fr: 'French (Français)',
    de: 'German (Deutsch)',
    it: 'Italian (Italiano)',
    pt: 'Portuguese (Português)',
    ru: 'Russian (Русский)',
    ja: 'Japanese (日本語)',
    zh: 'Chinese (中文)',
    ar: 'Arabic (العربية)',
    hi: 'Hindi (हिन्दी)',
  };
  return languages[code] || 'English';
}

// Parse products from AI response (JSON format) to JSON
function parseProductsFromResponse(text: string): { products: any[], cleanedText: string } {
  const products: any[] = [];

  if (!text || typeof text !== 'string') {
    console.log('[Backend Parse Products] No text provided or invalid type');
    return { products: [], cleanedText: text || '' };
  }

  // First try to parse JSON format (new format)
  try {
    // Look for JSON code block
    const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/i) || text.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonBlockMatch) {
      const jsonText = jsonBlockMatch[1].trim();
      const parsed = JSON.parse(jsonText);
      if (parsed.products && Array.isArray(parsed.products)) {
        products.push(...parsed.products);
        console.log('[Backend Parse Products] Found', products.length, 'products in JSON format');
        // Remove JSON block from text
        let cleanedText = text.replace(/```json\s*[\s\S]*?\s*```/gi, '').replace(/```\s*[\s\S]*?\s*```/gi, '').trim();
        return { products, cleanedText };
      }
    }

    // Try to find JSON object directly in text
    const jsonObjectMatch = text.match(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/);
    if (jsonObjectMatch) {
      const parsed = JSON.parse(jsonObjectMatch[0]);
      if (parsed.products && Array.isArray(parsed.products)) {
        products.push(...parsed.products);
        console.log('[Backend Parse Products] Found', products.length, 'products in JSON object format');
        // Remove JSON object from text
        let cleanedText = text.replace(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/, '').trim();
        return { products, cleanedText };
      }
    }
  } catch (jsonError: any) {
    console.log('[Backend Parse Products] JSON parse failed, trying markdown format:', jsonError.message);
  }

  // Fallback to markdown format (old format for backward compatibility)
  const productBlockRegex = /\[PRODUCT_IMAGE:([^:]+):([^\]]+)\]([\s\S]*?)(?=\[PRODUCT_IMAGE:|$|===)/gi;
  let blockMatch;
  let matchCount = 0;

  while ((blockMatch = productBlockRegex.exec(text)) !== null) {
    matchCount++;
    const productName = blockMatch[1].trim();
    const imageUrl = blockMatch[2].trim();
    const detailsBlock = blockMatch[3].trim();

    // Extract details from the block
    const nameMatch = detailsBlock.match(/\*\*([^*]+)\*\*/) ||
      detailsBlock.match(/^([^\n]+)/) ||
      detailsBlock.match(/Name[:\s]+([^\n]+)/i);
    const priceMatch = detailsBlock.match(/Price[:\s]+([^\n]+)/i) ||
      detailsBlock.match(/\$([\d,]+\.?\d*)/) ||
      detailsBlock.match(/(\d+\.?\d*)\s*(?:TRY|USD|EUR|TL)/i);
    const stockMatch = detailsBlock.match(/Stock[:\s]+([^\n]+)/i) ||
      detailsBlock.match(/(In Stock|Out of Stock|Stokta|Stokta Yok)/i);
    const descMatch = detailsBlock.match(/Description[:\s]+([^\n]+)/i) ||
      detailsBlock.match(/Desc[:\s]+([^\n]+)/i);
    const linkMatch = detailsBlock.match(/Link[:\s]+([^\n]+)/i) ||
      detailsBlock.match(/(https?:\/\/[^\s\n]+)/i);

    const finalName = nameMatch ? nameMatch[1].trim() : productName;

    const product = {
      name: finalName,
      image: imageUrl,
      price: priceMatch ? priceMatch[1].trim() : 'Price information not available',
      stock: stockMatch ? stockMatch[1].trim() : 'Stock status unknown',
      description: descMatch ? descMatch[1].trim() : 'No description',
      link: linkMatch ? linkMatch[1].trim() : '#'
    };

    products.push(product);
    console.log('[Backend Parse Products] Found product (markdown):', product.name);
  }

  console.log('[Backend Parse Products] Total products parsed:', products.length);

  // Remove product blocks from text (both JSON and markdown)
  let cleanedText = text;
  cleanedText = cleanedText.replace(/```json\s*[\s\S]*?\s*```/gi, '').trim();
  cleanedText = cleanedText.replace(/```\s*[\s\S]*?\s*```/gi, '').trim();
  cleanedText = cleanedText.replace(/\{\s*"products"\s*:\s*\[[\s\S]*?\]\s*\}/, '').trim();
  cleanedText = cleanedText.replace(/\[PRODUCT_IMAGE:[^\]]+\][\s\S]*?(?=\[PRODUCT_IMAGE:|$|===)/gi, '').trim();

  return { products, cleanedText };
}

// Convert WooCommerce order directly to our order format (no AI conversion needed)
function convertWooCommerceOrderToOrderFormat(woocommerceOrder: any): any | null {
  try {
    // Get tracking number
    let trackingNumber: string | null = null;
    if (woocommerceOrder.meta_data && woocommerceOrder.meta_data.length > 0) {
      const trackingMeta = woocommerceOrder.meta_data.find((m: any) => {
        const key = (m.key || '').toLowerCase();
        return key.includes('tracking') || key.includes('kargo') || key.includes('shipment');
      });
      if (trackingMeta) {
        trackingNumber = String(trackingMeta.value || '');
      }
    }

    // Get tracking from shipping lines
    if (!trackingNumber && woocommerceOrder.shipping_lines && woocommerceOrder.shipping_lines.length > 0) {
      for (const shippingLine of woocommerceOrder.shipping_lines) {
        if (shippingLine.meta_data && shippingLine.meta_data.length > 0) {
          const shippingMeta = shippingLine.meta_data.find((m: any) => {
            const key = (m.key || '').toLowerCase();
            return key.includes('tracking') || key.includes('kargo');
          });
          if (shippingMeta) {
            trackingNumber = String(shippingMeta.value || '');
            break;
          }
        }
      }
    }

    // Calculate estimated delivery
    let estimatedDelivery: string | null = null;
    const orderDate = new Date(woocommerceOrder.date_created);
    if (woocommerceOrder.date_completed) {
      const completedDate = new Date(woocommerceOrder.date_completed);
      estimatedDelivery = completedDate.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } else {
      const estimatedDate = new Date(orderDate);
      estimatedDate.setDate(estimatedDate.getDate() + 7);
      estimatedDelivery = estimatedDate.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }

    // Status mapping
    const statusMap: { [key: string]: string } = {
      'pending': 'Ödeme Bekleniyor',
      'processing': 'İşleniyor',
      'on-hold': 'Beklemede',
      'completed': 'Tamamlandı',
      'cancelled': 'İptal Edildi',
      'refunded': 'İade Edildi',
      'failed': 'Başarısız'
    };

    const statusText = statusMap[woocommerceOrder.status] || woocommerceOrder.status;

    // Format order date
    const orderDateStr = new Date(woocommerceOrder.date_created).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Convert line items
    const items: any[] = [];
    if (woocommerceOrder.line_items && woocommerceOrder.line_items.length > 0) {
      woocommerceOrder.line_items.forEach((item: any) => {
        items.push({
          name: item.name || 'Unknown Product',
          quantity: String(item.quantity || '1'),
          price: `${item.total} ${woocommerceOrder.currency || 'EUR'}`,
          unitPrice: `${item.price} ${woocommerceOrder.currency || 'EUR'}`,
          image: item.image?.src || null,
          sku: item.sku || null,
          description: item.meta_data?.find((m: any) => m.key === '_product_description')?.value || null,
          category: null // WooCommerce API doesn't provide category in line_items
        });
      });
    }

    return {
      number: String(woocommerceOrder.number || woocommerceOrder.id),
      status: statusText,
      date: orderDateStr,
      total: `${woocommerceOrder.total} ${woocommerceOrder.currency || 'EUR'}`,
      payment: woocommerceOrder.payment_method_title || null,
      tracking: trackingNumber,
      delivery: estimatedDelivery,
      items: items
    };
  } catch (error: any) {
    console.error('[Convert WooCommerce Order] Error:', error);
    return null;
  }
}

// Parse orders from AI response (markdown format) to JSON
function parseOrdersFromResponse(text: string): { orders: any[], cleanText: string } {
  const orders: any[] = [];

  // Try ORDERSTART/ORDER_END format first (new format)
  // Match both [ORDERSTART] and [ORDER_END] (case insensitive, with or without spaces)
  const orderStartRegex = /\[ORDERSTART\]\s*([\s\S]*?)\s*\[ORDER_END\]/gi;
  let orderStartMatch;
  let lastIndex = 0;

  while ((orderStartMatch = orderStartRegex.exec(text)) !== null) {
    const orderBlock = orderStartMatch[1].trim();
    console.log('[Backend Parse Orders] Found ORDERSTART block at index:', orderStartMatch.index, 'length:', orderBlock.length);
    console.log('[Backend Parse Orders] Order block preview:', orderBlock.substring(0, 200));
    const order = extractOrderDetailsFromOrderStart(orderBlock);
    if (order) {
      orders.push(order);
      console.log('[Backend Parse Orders] ✅ Parsed order:', order.number, 'items:', order.items?.length || 0);
    } else {
      console.log('[Backend Parse Orders] ❌ Failed to parse order from ORDERSTART block');
      console.log('[Backend Parse Orders] Block content:', orderBlock);
    }
    lastIndex = orderStartMatch.index + orderStartMatch[0].length;
  }

  if (orders.length === 0) {
    console.log('[Backend Parse Orders] No ORDERSTART blocks found in text');
    console.log('[Backend Parse Orders] Text preview:', text.substring(0, 500));
  }

  // Try structured format: === ORDER INFORMATION (Order #XXX) ===
  if (orders.length === 0) {
    const orderBlockRegex1 = /=== ORDER INFORMATION \(Order #([^)]+)\) ===([\s\S]*?)(?=== ORDER INFORMATION|=== CUSTOMER ORDERS|=== ORDER TRACKING RULES|$)/gi;
    let blockMatch1;

    while ((blockMatch1 = orderBlockRegex1.exec(text)) !== null) {
      const orderNumber = blockMatch1[1].trim();
      const orderBlock = blockMatch1[2].trim();

      const order = extractOrderDetailsFromBlock(orderBlock, orderNumber);
      if (order) orders.push(order);
    }
  }

  // Try markdown format if no orders found: **Order Number:** #XXX
  if (orders.length === 0) {
    const orderNumberMatch = text.match(/\*\*(?:Order Number|Sipariş Numarası):\*\*\s*#?(\d+)/i);
    if (orderNumberMatch) {
      const orderNumber = orderNumberMatch[1].trim();
      const orderStart = text.indexOf(orderNumberMatch[0]);
      let orderEnd = text.indexOf('\n\n', orderStart + 200);
      if (orderEnd === -1) orderEnd = text.length;
      const orderBlock = text.substring(orderStart, orderEnd);

      const order = extractOrderDetailsFromMarkdown(orderBlock, orderNumber);
      if (order) orders.push(order);
    }
  }

  // Remove order blocks from text
  let cleanText = text;
  cleanText = cleanText.replace(/\[ORDERSTART\][\s\S]*?\[ORDER_END\]/gi, '').trim();
  cleanText = cleanText.replace(/=== ORDER INFORMATION[^=]*===([\s\S]*?)(?=== ORDER INFORMATION|=== CUSTOMER ORDERS|=== ORDER TRACKING RULES|$)/gi, '').trim();
  cleanText = cleanText.replace(/=== ORDER TRACKING RULES ===[\s\S]*/gi, '').trim();
  cleanText = cleanText.replace(/=== CUSTOMER ORDERS ===[\s\S]*/gi, '').trim();
  cleanText = cleanText.replace(/\*\*(?:Order Number|Sipariş Numarası):\*\*[^\n]*[\s\S]*?(?=\n\n|$)/gi, '').trim();

  return { orders, cleanText };
}

// Extract order details from ORDERSTART format
function extractOrderDetailsFromOrderStart(orderBlock: string): any | null {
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
  const items: any[] = [];
  const itemsSectionMatch = orderBlock.match(/ITEMS:\s*([\s\S]*?)(?=\n\s*(?:STATUS|DATE|TOTAL|PAYMENT|TRACKING|DELIVERY|ORDERNUMBER|$))/i);
  if (itemsSectionMatch) {
    const itemsText = itemsSectionMatch[1];
    console.log('[Backend Parse Orders] Items text:', itemsText.substring(0, 200));
    const itemLines = itemsText.split('\n').filter((line: string) => {
      const trimmed = line.trim();
      return trimmed.startsWith('-') || trimmed.match(/^\d+\./) || trimmed.length > 0;
    });

    console.log('[Backend Parse Orders] Found', itemLines.length, 'item lines');

    itemLines.forEach((line: string) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;

      // Try format 1: - Product Name x1 (0.00 EUR)
      const itemMatch1 = trimmedLine.match(/-\s*(.+?)\s+x(\d+)\s*\(([^)]+)\)/i);
      if (itemMatch1) {
        const itemName = itemMatch1[1].trim();
        const quantity = itemMatch1[2].trim();
        const price = itemMatch1[3].trim();

        console.log('[Backend Parse Orders] ✅ Parsed item (format 1):', itemName, 'x', quantity, price);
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

        console.log('[Backend Parse Orders] ✅ Parsed item (format 2):', itemName, 'x', quantity, totalPrice);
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

        console.log('[Backend Parse Orders] ✅ Parsed item (format 3 - no price):', itemName, 'x', quantity);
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
          console.log('[Backend Parse Orders] ✅ Parsed item (format 4 - name only):', itemName);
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

      console.log('[Backend Parse Orders] ❌ Could not parse item line:', trimmedLine);
    });
  } else {
    console.log('[Backend Parse Orders] ❌ No ITEMS section found in order block');
  }

  console.log('[Backend Parse Orders] Total items parsed:', items.length);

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
function extractOrderDetailsFromBlock(orderBlock: string, orderNumber: string): any | null {
  const statusMatch = orderBlock.match(/Order Status:\s*([^\n]+)/i);
  const dateMatch = orderBlock.match(/Order Date:\s*([^\n]+)/i);
  const totalMatch = orderBlock.match(/Total Amount:\s*([^\n]+)/i);
  const paymentMatch = orderBlock.match(/Payment Method:\s*([^\n]+)/i);
  const trackingMatch = orderBlock.match(/Tracking Number:\s*([^\n]+)/i);
  const deliveryMatch = orderBlock.match(/Estimated Delivery Date:\s*([^\n]+)/i);

  // Extract order items
  const items: any[] = [];
  const itemsSectionMatch = orderBlock.match(/Order Items:([\s\S]*?)(?=\nSubtotal|\nShipping Method|\nTotal:|$)/i);
  if (itemsSectionMatch) {
    const itemsText = itemsSectionMatch[1];
    const itemLines = itemsText.split('\n').filter((line: string) => line.trim().match(/^\d+\./));

    itemLines.forEach((line: string) => {
      const itemMatch = line.match(/^\d+\.\s*(.+?)(?:\s*\(SKU:[^)]+\))?\s*-\s*Quantity:\s*(\d+)\s*-\s*Unit Price:\s*([^\n]+)\s*-\s*Total:\s*([^\n]+)/i);
      if (itemMatch) {
        const itemName = itemMatch[1].trim();
        const quantity = itemMatch[2].trim();
        const unitPrice = itemMatch[3].trim();
        const totalPrice = itemMatch[4].trim();

        // Try to find image in the items text
        const imageMatch = itemsText.match(new RegExp(itemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?Image:\\s*([^\\n]+)', 'i'));

        items.push({
          name: itemName,
          quantity: quantity,
          price: totalPrice,
          unitPrice: unitPrice,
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

// Extract order details from markdown format
function extractOrderDetailsFromMarkdown(orderBlock: string, orderNumber: string): any | null {
  const statusMatch = orderBlock.match(/\*\*(?:Order Status|Sipariş Durumu):\*\*\s*([^\n]+)/i);
  const dateMatch = orderBlock.match(/\*\*(?:Order Date|Sipariş Tarihi):\*\*\s*([^\n]+)/i);
  const totalMatch = orderBlock.match(/\*\*(?:Total Amount|Toplam Tutar):\*\*\s*([^\n]+)/i);
  const paymentMatch = orderBlock.match(/\*\*(?:Payment Method|Ödeme Yöntemi):\*\*\s*([^\n]+)/i);
  const trackingMatch = orderBlock.match(/\*\*(?:Tracking Number|Takip Numarası):\*\*\s*([^\n]+)/i);
  const deliveryMatch = orderBlock.match(/\*\*(?:Estimated Delivery|Tahmini Teslimat):\*\*\s*([^\n]+)/i);

  // Extract order items from markdown list format
  const items: any[] = [];
  const itemsSectionMatch = orderBlock.match(/\*\*(?:Order Items|Sipariş Ürünleri):\*\*([\s\S]*?)(?=\n\*\*|$)/i);
  if (itemsSectionMatch) {
    const itemsText = itemsSectionMatch[1];
    const itemLines = itemsText.split('\n').filter((line: string) => line.trim().startsWith('*') || line.trim().startsWith('-'));

    itemLines.forEach((line: string) => {
      const itemMatch = line.match(/[*-]\s*(\d+)\s*(?:x|adet|pcs|piece)\s*(.+?)\s*-\s*([^\n]+)/i);
      if (itemMatch) {
        const quantity = itemMatch[1].trim();
        const itemName = itemMatch[2].trim();
        const price = itemMatch[3].trim();

        items.push({
          name: itemName,
          quantity: quantity,
          price: price,
          image: null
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

// OPTIONS handler for CORS
export async function OPTIONS(request: NextRequest) {
  // Get chatbotId from query param for preflight
  const chatbotId = request.nextUrl.searchParams.get('chatbotId');

  if (chatbotId) {
    return handleOptionsWithChatbot(request, chatbotId);
  }

  return handleOptions();
}

// Helper function to extract text from PDF - returns text, page count, and file size
async function extractTextFromPDF(pdfUrl: string): Promise<{ text: string; pageCount: number; fileSize: number }> {
  try {
    let pdfBuffer: Buffer | null = null;

    // If it's a full URL, download it
    if (pdfUrl.startsWith('http')) {
      console.log('Downloading PDF from URL:', pdfUrl);
      const response = await fetch(pdfUrl);
      if (!response.ok) {
        throw new Error(`PDF could not be downloaded: ${response.statusText} (${response.status})`);
      }
      const arrayBuffer = await response.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
      console.log('PDF downloaded, size:', pdfBuffer.length, 'bytes');
    } else {
      // Local file path - try multiple locations
      const possiblePaths = [
        path.join(process.cwd(), 'public', pdfUrl.replace(/^\//, '')),
        path.join(process.cwd(), 'uploads', pdfUrl.replace(/^\/uploads\//, '')),
        path.join(process.cwd(), pdfUrl.replace(/^\//, '')),
      ];

      let fileFound = false;
      for (const filePath of possiblePaths) {
        try {
          const fs = await import('fs/promises');
          await fs.access(filePath);
          pdfBuffer = await readFile(filePath);
          console.log('PDF read from local path:', filePath, 'size:', pdfBuffer.length, 'bytes');
          fileFound = true;
          break;
        } catch (fsError) {
          // Try next path
          continue;
        }
      }

      if (!fileFound) {
        throw new Error(`PDF file not found: ${pdfUrl}`);
      }
    }

    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error('PDF file is empty');
    }

    // Customer Support: Max 5MB file size
    const maxFileSize = 5 * 1024 * 1024; // 5MB
    if (pdfBuffer.length > maxFileSize) {
      throw new Error(`PDF file is too large (${Math.round(pdfBuffer.length / 1024 / 1024)}MB). Maximum 5MB is supported.`);
    }

    console.log('Parsing PDF, buffer size:', pdfBuffer.length);
    // @ts-ignore - pdf-parse doesn't have type definitions
    const data = await pdfParse(pdfBuffer);

    if (!data.text || data.text.trim().length === 0) {
      throw new Error('Text could not be extracted from PDF file. The file may be image-based or protected.');
    }

    const pageCount = data.numpages || 1;
    console.log('PDF text extracted successfully, length:', data.text.length, 'pages:', pageCount);

    return {
      text: data.text,
      pageCount: pageCount,
      fileSize: pdfBuffer.length
    };
  } catch (error: any) {
    console.error('Error extracting text from PDF:', error);
    throw new Error(`PDF analysis failed: ${error.message}`);
  }
}

// Token-optimized PDF processing for customer support
// Limits: ~2000 tokens = ~8000 characters for PDF content
function processPDFTextForSupport(pdfText: string, pageCount: number): string {
  const MAX_CHARS = 8000; // ~2000 tokens
  const CHARS_PER_PAGE = 1500; // Average characters per page

  // 1-3 pages: Full analysis (small invoice/receipt)
  if (pageCount <= 3) {
    if (pdfText.length <= MAX_CHARS) {
      return pdfText; // Full content
    }
    // If too long, truncate
    return pdfText.substring(0, MAX_CHARS) + '\n\n[... PDF content truncated ...]';
  }

  // 4-10 pages: First 3 pages sufficient (medium document)
  if (pageCount <= 10) {
    const first3Pages = Math.min(4500, pdfText.length); // ~3 pages
    return pdfText.substring(0, first3Pages) +
      `\n\n[... PDF content truncated. Total ${pageCount} pages, showing first 3 pages ...]`;
  }

  // 11+ pages: Only first 2 pages + request summary (large document)
  const first2Pages = Math.min(3000, pdfText.length); // ~2 pages
  return pdfText.substring(0, first2Pages) +
    `\n\n[... PDF content truncated. Total ${pageCount} pages, showing only first 2 pages. Please specify a specific section or page number ...]`;
}

export async function POST(request: NextRequest) {
  try {
    const { chatbotId, conversationId, message, sentimentAnalysis, imageUrl, pdfUrl } = await request.json();

    if (!chatbotId || (!message && !imageUrl && !pdfUrl)) {
      const response = NextResponse.json(
        { error: "Chatbot ID and message, image or PDF are required" },
        { status: 400 }
      );
      return handleCors(response); // chatbotId yok, wildcard CORS kullanma
    }

    // Widget security check
    const { response: securityResponse, chatbot } = await validateWidgetRequestWithResponse(
      request,
      chatbotId
    );

    if (securityResponse) {
      return securityResponse; // Security error
    }

    if (!chatbot) {
      const response = NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Optional store connector: only when feature flag + chatbot toggle are on.
    // Second-platform (legacy) path stays off — one generic connector only.
    if (!areStoreIntegrationsEnabled()) {
      (chatbot as any).woocommerceEnabled = false;
    }
    (chatbot as any).shopifyEnabled = false;

    // Check chatbot mode
    if (chatbot.mode === 'manual') {
      const response = NextResponse.json(
        { error: "This chatbot is in manual mode. A human agent will respond shortly." },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    if (!chatbot.aiEnabled) {
      const response = NextResponse.json(
        { error: "AI is disabled for this chatbot" },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Check AI response limit (not for sentiment analysis)
    if (!sentimentAnalysis) {
      const aiLimitCheck = await checkAiResponseLimit(chatbot.userId);

      if (!aiLimitCheck.canSend) {
        const response = NextResponse.json(
          {
            error: aiLimitCheck.error || "You have reached your monthly AI response limit",
            limitInfo: {
              currentCount: aiLimitCheck.currentCount,
              maxAllowed: aiLimitCheck.maxAllowed,
              plan: aiLimitCheck.plan,
              resetDate: aiLimitCheck.resetDate,
            }
          },
          { status: 403 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    }

    // Check conversation AI status (skip for sentiment analysis)
    let conversationCustomerName = '';
    let conversationCustomerEmail = '';
    if (conversationId && !sentimentAnalysis) {
      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
      });

      if (conversation && conversation.aiEnabled === false) {
        const response = NextResponse.json(
          { error: "AI is disabled for this conversation. Admin is handling manually." },
          { status: 400 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      if (conversation) {
        conversationCustomerName = conversation.visitorName || '';
        conversationCustomerEmail = conversation.visitorEmail || '';
      }
    }

    // Get conversation history (optimized: last 5 messages only to reduce token usage)
    // Skip history and knowledge base for sentiment analysis
    let validHistory: any[] = [];
    let knowledgeContext = '';

    if (!sentimentAnalysis) {
      const messages = conversationId
        ? await prisma.message.findMany({
          where: { conversationId },
          orderBy: { createdAt: "desc" },
          take: 5,
        }).then(msgs => msgs.reverse()) // Reverse to get chronologically ascending order
        : [];

      // Remove file metadata from messages to reduce token usage
      const optimizedMessages = messages.map(msg => ({
        role: msg.sender === "USER" ? "user" : "assistant",
        content: msg.content || (msg.fileName ? `[Attachment: ${msg.fileName}]` : ""),
      }));

      // Remove the last message if it matches the current message (to avoid duplicate)
      // The current message is already being sent as a parameter, so we don't need it in history
      let filteredMessages = optimizedMessages;
      if (filteredMessages.length > 0) {
        const lastMessage = filteredMessages[filteredMessages.length - 1];
        // If last message is from user and matches current message, remove it
        if (lastMessage.role === "user" && lastMessage.content.trim() === message.trim()) {
          filteredMessages = filteredMessages.slice(0, -1);
          console.log("Removed duplicate message from history");
        }
      }

      // Ensure first message is from user (required for Gemini)
      // If conversation starts with bot message, skip it
      validHistory = filteredMessages;
      if (filteredMessages.length > 0 && filteredMessages[0].role === "assistant") {
        validHistory = filteredMessages.slice(1);
        console.log("Warning: Skipping initial bot message for Gemini compatibility");
      }

      // RAG: Semantic search for relevant knowledge base entries
      try {
        const { semanticSearch, buildKnowledgeContext } = await import('@/lib/rag');
        const { getDefaultEmbeddingModel } = await import('@/lib/embeddings');

        // Determine embedding model (uses ENV or chatbot AI model)
        const embeddingModel = getDefaultEmbeddingModel(chatbot.aiModel);

        console.log(`[RAG] Using ${embeddingModel} embeddings for semantic search`);

        // Perform semantic search
        const ragResults = await semanticSearch(
          chatbotId,
          message,
          10, // Top 10 results (Increased for broad context)
          0.5, // Minimum 50% similarity
          embeddingModel,
          chatbot.aiModel
        );

        if (ragResults && ragResults.length > 0) {
          console.log(`[RAG] Found ${ragResults.length} relevant knowledge entries`);

          // RAG Limit increased to 20000 for better context (support broad questions)
          knowledgeContext = buildKnowledgeContext(ragResults, 20000);

          // Customize instruction based on responseStyle
          const style = (chatbot as any).responseStyle || 'balanced';
          let styleInstruction = '';

          if (style === 'strict') {
            styleInstruction = '\n\nRESPONSE STYLE: STRICT.\nYou must ONLY use the provided knowledge base information. If the answer is not in the knowledge base, politely state that you do not have that information. Do NOT use general knowledge or make up facts.';
          } else if (style === 'creative') {
            styleInstruction = '\n\nRESPONSE STYLE: CREATIVE.\nUse the knowledge base as a foundation, but feel free to specific details are missing, use your general knowledge to be helpful and conversational. Engage with the user naturally.';
          } else {
            // Balanced (Default)
            styleInstruction = '\n\nRESPONSE STYLE: BALANCED (Professional & Helpful).\nPrioritize knowledge base facts, but maintain a polite, helpful customer service tone. Answer from the knowledge base first; only mention optional store features if they appear in the provided context.';
          }

          knowledgeContext += styleInstruction;

          // Track knowledge usage (non-blocking)
          if (!sentimentAnalysis && conversationId) {
            fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/chatbots/${chatbotId}/knowledge/analytics`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                entryIds: ragResults.map(r => r.id),
                query: message,
                similarityScores: ragResults.map(r => r.similarity),
              }),
            }).catch(err => console.error('[RAG] Failed to track usage:', err));
          }
        } else {
          console.log('[RAG] No relevant knowledge found, trying fallback keyword search');

          // Fallback: Simple keyword matching if no vector results
          const knowledgeBase = await prisma.knowledgeBase.findMany({
            where: {
              chatbotId,
              isActive: true,
            },
            take: 10,
          });

          if (knowledgeBase.length > 0) {
            const messageLower = message.toLowerCase();
            const relevantEntries = knowledgeBase.filter(entry => {
              const titleLower = entry.title.toLowerCase();
              const contentLower = entry.content.toLowerCase();
              return titleLower.includes(messageLower) ||
                contentLower.includes(messageLower) ||
                messageLower.split(' ').some((word: string) =>
                  word.length > 3 && (titleLower.includes(word) || contentLower.includes(word))
                );
            });

            const entriesToShow = relevantEntries.length > 0
              ? relevantEntries.slice(0, 10)
              : knowledgeBase.slice(0, 5);

            if (entriesToShow.length > 0) {
              knowledgeContext = '\n\n=== COMPANY KNOWLEDGE BASE ===\nUse the information below as your primary source of truth. act like a helpful HUMAN assistant.\n\nGUIDELINES:\n1. If the user asks about our business/products: STRICTLY use the information below.\n2. If the user asks a general question: Answer naturally.\n3. **IMPORTANT**: If the user asks a BROAD question (e.g., "tell me about AI", "what features do you have?"): \n   - First, **LIST THE MAIN TOPICS** as bullet points.\n   - Then, provide a **COMPREHENSIVE and DETAILED** summary of each topic.\n   - Summarize ALL relevant points from the information below.\n4. Do not invent store/catalog features unless they appear in the context below.\n5. If the knowledge base doesn\'t have the specific answer: politely say you don\'t have that specific detail.\n\nINFORMATION:\n';

              entriesToShow.forEach((entry, index) => {
                const content = entry.content.length > 8000
                  ? entry.content.substring(0, 8000) + '...'
                  : entry.content;
                knowledgeContext += `${index + 1}. ${entry.title}\n${content}\n\n`;
              });

              knowledgeContext += '=== Remember to prioritize the information above for company-specific questions. ===\n';
            }
          }
        }
      } catch (ragError: any) {
        console.error('[RAG] Error during semantic search:', ragError);
        console.log('[RAG] Falling back to basic keyword search');

        // Final fallback: Basic search without RAG
        const knowledgeBase = await prisma.knowledgeBase.findMany({
          where: {
            chatbotId,
            isActive: true,
          },
          take: 5,
        });

        if (knowledgeBase.length > 0) {
          const style = (chatbot as any).responseStyle || 'balanced';

          let introText = '\n\n=== COMPANY KNOWLEDGE BASE ===\n';

          if (style === 'strict') {
            introText += 'STRICTLY use the information below. Do NOT use outside knowledge.\n\n';
          } else if (style === 'creative') {
            introText += 'Use the information below as a guide, but feel free to be creative and helpful with your own knowledge.\n\n';
          } else {
            introText += 'Use the information below as your primary source. You may use general knowledge to be helpful.\n\n';
          }

          knowledgeContext = introText;

          knowledgeBase.forEach((entry, index) => {
            knowledgeContext += `${index + 1}. ${entry.title}\n${entry.content.substring(0, 8000)}...\n\n`;
          });
        }
      }
    }

    // Language instruction based on chatbot settings
    // CRITICAL: Force the AI to detect and use the user's language
    const languageInstruction = `\n\nLANGUAGE INSTRUCTION (HIGHEST PRIORITY):
1. DETECT the language of the user's message.
2. RESPOND IN THE SAME LANGUAGE as the user's message.
3. IGNORE the default language setting if the user speaks a different language.
4. Example: If the user speaks Russian, respond in Russian. If they speak Turkish, respond in Turkish.
5. Your default language is ${getLanguageName(chatbot.language || 'en')}, but ONLY use this if you cannot detect the user's language or if they speak this language.`;

    // Conversation ending detection instruction
    const conversationEndingInstruction = !sentimentAnalysis
      ? `\n\nIMPORTANT INSTRUCTION FOR CONVERSATION MANAGEMENT:
- ONLY add the tag [CONVERSATION_ENDED] at the very end of your response when ALL of these conditions are met:
  1. The customer has asked a question or had a problem
  2. You have fully answered their question or solved their problem
  3. The customer explicitly confirms satisfaction (says "thank you", "that's all", "problem solved", "no more questions", "goodbye", etc.)
  4. There have been at least 3-4 message exchanges (not just greetings)
- NEVER add [CONVERSATION_ENDED] in these situations:
  - Customer is just greeting you (hello, hi, merhaba, etc.)
  - Customer is asking their first question
  - Customer might have follow-up questions
  - Conversation just started (less than 3-4 messages exchanged)
  - Customer hasn't explicitly confirmed they're done
- Examples of when to add [CONVERSATION_ENDED]:
  - Customer: "Thank you, that's all I needed" → You: "You're welcome! [CONVERSATION_ENDED]"
  - Customer: "Problem solved, goodbye" → You: "Great! Have a nice day! [CONVERSATION_ENDED]"
- Examples of when NOT to add [CONVERSATION_ENDED]:
  - Customer: "Hello" or "Merhaba" → You: "Hello! How can I help you?" (NO TAG)
  - Customer: "I have a question" → You: "Sure, what's your question?" (NO TAG)
  - Customer: "Thanks" (but might have more questions) → You: "You're welcome!" (NO TAG)

HUMAN AGENT REQUEST DETECTION:
- If the customer requests to speak with a human agent, real person, live support, or human representative, add the tag [HUMAN_AGENT_REQUESTED] at the very end of your response.
- Examples: "I want to talk to a real person", "Can I speak with a human?", "I need human support", "Connect me to an agent"
- When you add this tag, let the customer know that you're connecting them to a human agent who will assist them shortly.

LEAD CAPTURE DETECTION:
- If the customer provides contact information (email, phone, company name, or shows interest in products/services), add the tag [LEAD_CAPTURED] at the very end of your response.
- Examples of when to add [LEAD_CAPTURED]:
  - Customer provides email: "my email is john@example.com"
  - Customer provides phone: "call me at 555-1234"
  - Customer mentions company: "I work at Acme Corp"
  - Customer shows purchase interest: "I want to buy", "I'm interested in pricing", "Tell me about your products"
  - Customer asks for quote or demo: "Can I get a quote?", "I'd like a demo"
- When you add this tag, continue the conversation naturally. The system will automatically capture the lead information.`
      : '';

    // WooCommerce order tracking (if enabled) - CHECK FIRST before product search
    // AI will decide if this is an order query
    let orderContext = '';
    let isOrderQuery = false;
    let directOrdersFromWooCommerce: any[] = []; // Store orders converted directly from WooCommerce JSON
    let directOrdersFromShopify: any[] = []; // Store orders converted directly from Shopify JSON

    if (chatbot.woocommerceEnabled && chatbot.woocommerceDomain && chatbot.woocommerceUsername && chatbot.woocommerceAppPassword) {
      // Use AI to determine if this is an order tracking query
      try {
        const orderDetectionPrompt = `Analyze this customer message and determine if it's an order tracking/status inquiry, OR a product return/cancellation request. Return ONLY a JSON object:
{
  "isOrderQuery": true/false,
  "email": "customer@example.com" or null,
  "orderNumber": "12345" or null
}

Message: "${message}"

Examples:
- "My order number is 12345" → {"isOrderQuery": true, "email": null, "orderNumber": "12345"}
- "where is my order" → {"isOrderQuery": true, "email": null, "orderNumber": null}
- "my orders with test@example.com" → {"isOrderQuery": true, "email": "test@example.com", "orderNumber": null}
- "2611 testz@gmail.com" → {"isOrderQuery": true, "email": "testz@gmail.com", "orderNumber": "2611"}
- "I want to return a product" → {"isOrderQuery": true, "email": null, "orderNumber": null}
- "Cancel my order" → {"isOrderQuery": true, "email": null, "orderNumber": null}
- "Ürün iade" → {"isOrderQuery": true, "email": null, "orderNumber": null}
- "Siparişi iptal et" → {"isOrderQuery": true, "email": null, "orderNumber": null}
- "do you have men's coat" → {"isOrderQuery": false, "email": null, "orderNumber": null}
- "what are your products" → {"isOrderQuery": false, "email": null, "orderNumber": null}

Return ONLY the JSON object, nothing else.`;

        let detectionResult: any = { isOrderQuery: false, email: null, orderNumber: null };

        if (chatbot.aiModel.startsWith("gemini-") && genAI) {
          const model = genAI.getGenerativeModel({ model: chatbot.aiModel });
          const result = await model.generateContent(orderDetectionPrompt);
          const responseText = result.response.text();
          try {
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              detectionResult = JSON.parse(jsonMatch[0]);
            }
          } catch (e) {
            console.error('[WooCommerce Order] Failed to parse Gemini detection response:', e);
          }
        } else if (openai && chatbot.aiModel && !chatbot.aiModel.startsWith("gemini-")) {
          const response = await openai.chat.completions.create({
            model: chatbot.aiModel,
            messages: [
              { role: "system", content: "You are a JSON extractor. Return only valid JSON." },
              { role: "user", content: orderDetectionPrompt }
            ],
            temperature: 0.3,
            max_tokens: 150,
            response_format: { type: "json_object" }
          });
          const responseText = response.choices[0]?.message?.content || '{}';
          detectionResult = JSON.parse(responseText);
        }

        isOrderQuery = detectionResult.isOrderQuery === true;

        if (isOrderQuery) {
          console.log('[WooCommerce Order DEBUG] AI detected order query:', detectionResult);

          // Use the email and order number from AI detection, or try direct extraction
          try {
            let extractedEmail: string | null = detectionResult.email || null;
            let extractedOrderNumber: string | null = detectionResult.orderNumber || null;

            // If AI didn't extract, try direct pattern matching as fallback
            if (!extractedEmail) {
              const emailMatch = message.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
              if (emailMatch) {
                extractedEmail = emailMatch[0];
              } else if (conversationCustomerEmail) {
                extractedEmail = conversationCustomerEmail;
                console.log('[WooCommerce Order DEBUG] Using email from conversation context:', extractedEmail);
              }
            }

            if (!extractedOrderNumber) {
              const orderNumMatch = message.match(/(?:^|\s)(?:#|wc_order_)?(\d{3,})(?:\s|$)/i);
              if (orderNumMatch) {
                extractedOrderNumber = orderNumMatch[1];
              }
            }

            // If we found email or order number, use them
            if (extractedEmail || extractedOrderNumber) {
              console.log('[WooCommerce Order DEBUG] Using extracted values - Email:', extractedEmail, 'Order Number:', extractedOrderNumber);

              // Search for orders
              if (extractedOrderNumber) {
                console.log('[WooCommerce Order DEBUG] Searching by order number:', extractedOrderNumber);
                const orderResult = await getOrderByNumber(
                  chatbot.woocommerceDomain,
                  chatbot.woocommerceUsername,
                  chatbot.woocommerceAppPassword,
                  extractedOrderNumber
                );

                if (orderResult.order) {
                  // Store order directly in parsedOrders - no need for AI format conversion
                  const woocommerceOrder = orderResult.order;
                  console.log('[WooCommerce Order DEBUG] ✅ Order found by number:', woocommerceOrder.number);

                  // Convert WooCommerce order to our format directly
                  const convertedOrder = convertWooCommerceOrderToOrderFormat(woocommerceOrder);
                  if (convertedOrder) {
                    directOrdersFromWooCommerce.push(convertedOrder);
                    console.log('[WooCommerce Order DEBUG] ✅ Order converted to JSON format, items:', convertedOrder.items?.length || 0);
                  }

                  // Still provide context to AI for friendly message
                  orderContext = `\n\n=== ORDER INFORMATION (Order #${woocommerceOrder.number || woocommerceOrder.id}) ===\n`;
                  orderContext += `Order found. Display a friendly message to the customer.\n`;
                  orderContext += `=== ORDER INFORMATION ===\n`;
                } else {
                  console.log('[WooCommerce Order DEBUG] ❌ Order not found by number:', orderResult.error);
                }
              } else if (extractedEmail) {
                console.log('[WooCommerce Order DEBUG] Searching by email:', extractedEmail);
                const ordersResult = await searchOrdersByEmail(
                  chatbot.woocommerceDomain,
                  chatbot.woocommerceUsername,
                  chatbot.woocommerceAppPassword,
                  extractedEmail,
                  5
                );

                if (ordersResult.orders && ordersResult.orders.length > 0) {
                  // Convert all orders directly to JSON format
                  ordersResult.orders.forEach((woocommerceOrder) => {
                    const convertedOrder = convertWooCommerceOrderToOrderFormat(woocommerceOrder);
                    if (convertedOrder) {
                      directOrdersFromWooCommerce.push(convertedOrder);
                    }
                  });

                  // Still provide context to AI for friendly message
                  orderContext = `\n\n=== CUSTOMER ORDERS ===\n`;
                  orderContext += `Found ${ordersResult.orders.length} order(s). Display a friendly message to the customer.\n`;
                  orderContext += `=== ORDER INFORMATION ===\n`;
                  console.log('[WooCommerce Order DEBUG] ✅ Found', ordersResult.orders.length, 'orders by email, converted to JSON');
                } else {
                  console.log('[WooCommerce Order DEBUG] ❌ No orders found for email');
                }
              }
            } else {
              // No email or order number, but it's an order query
              // AI should ask for order number or email
              console.log('[WooCommerce Order DEBUG] Order query but no email/number - AI should ask');
              orderContext = '\n\n=== ORDER TRACKING REQUEST ===\n';
              orderContext += 'The customer is asking about their order but did not provide order number or email.\n';
              orderContext += 'Ask them: "Please provide your order number or email address."\n';
            }
          } catch (error: any) {
            console.error('[WooCommerce Order DEBUG] Error processing order query:', error);
          }
        } else {
          console.log('[WooCommerce Order DEBUG] AI determined this is NOT an order query');
        }
      } catch (error: any) {
        console.error('[WooCommerce Order DEBUG] Error in AI order detection:', error);
        // If AI detection fails, default to not being an order query
        isOrderQuery = false;
      }
    }

    // Shopify Order Tracking - if Shopify is enabled and order query detected
    if (isOrderQuery && chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyAdminApiToken) {
      console.log('[Shopify Order DEBUG] 🛍️ Shopify order tracking enabled, processing order query...');

      try {
        let extractedEmail: string | null = null;

        // Try to extract email from AI detection result or direct pattern matching
        const emailMatch = message.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
        if (emailMatch) {
          extractedEmail = emailMatch[0];
        } else if (conversationCustomerEmail) {
          extractedEmail = conversationCustomerEmail;
          console.log('[Shopify Order DEBUG] Using email from conversation context:', extractedEmail);
        }

        if (extractedEmail) {
          console.log('[Shopify Order DEBUG] Searching orders for email:', extractedEmail);

          // Import Shopify order function
          const { getShopifyCustomerOrders, formatShopifyOrdersForWidget } = await import('@/lib/store-cart');

          // Get orders from Shopify Admin API
          const ordersResult = await getShopifyCustomerOrders(
            chatbot.shopifyStoreUrl,
            chatbot.shopifyAdminApiToken,
            extractedEmail,
            5 // limit to 5 orders
          );

          if (ordersResult.orders && ordersResult.orders.length > 0) {
            console.log('[Shopify Order DEBUG] ✅ Found', ordersResult.orders.length, 'orders for customer');

            // Format orders for widget display
            const formattedOrders = formatShopifyOrdersForWidget(ordersResult.orders);

            // Add formatted orders to directOrdersFromShopify array
            formattedOrders.forEach((order: any) => {
              directOrdersFromShopify.push(order);
            });

            // Provide context to AI for friendly message
            orderContext = `\n\n=== SHOPIFY CUSTOMER ORDERS ===\n`;
            orderContext += `Found ${ordersResult.orders.length} order(s) for ${extractedEmail}. Display a friendly message to the customer.\n`;
            orderContext += `=== ORDER INFORMATION ===\n`;

            console.log('[Shopify Order DEBUG] ✅ Orders formatted and added to response');
          } else if (ordersResult.error) {
            console.log('[Shopify Order DEBUG] ❌ Error retrieving orders:', ordersResult.error);
          } else {
            console.log('[Shopify Order DEBUG] ❌ No orders found for email:', extractedEmail);
          }
        } else {
          // No email provided, ask for it
          console.log('[Shopify Order DEBUG] Order query but no email - AI should ask');
          orderContext = '\n\n=== SHOPIFY ORDER TRACKING REQUEST ===\n';
          orderContext += 'The customer is asking about their order but did not provide an email address.\n';
          orderContext += 'Ask them: "Please provide your email address to track your order."\n';
        }
      } catch (error: any) {
        console.error('[Shopify Order DEBUG] Error processing Shopify order query:', error);
      }
    }


    // E-commerce product search (WooCommerce or Shopify) - ONLY if NOT an order query
    // AI will analyze the message and extract keyword if it's a product query
    let productContext = '';
    let directProductsFromAI: any[] = []; // Store products if AI returns JSON directly (Shopify or WooCommerce)

    let productSearchAttempted = false;
    if (!isOrderQuery) {
      // CRITICAL DEBUG: Check Shopify configuration
      console.log('========================================');
      console.log('[E-commerce Config DEBUG] Checking configuration...');
      console.log('[E-commerce Config DEBUG] Is Order Query?', isOrderQuery);
      console.log('[E-commerce Config DEBUG] WooCommerce Enabled:', chatbot.woocommerceEnabled);
      console.log('[E-commerce Config DEBUG] WooCommerce Domain:', chatbot.woocommerceDomain || 'NOT SET');
      console.log('[E-commerce Config DEBUG] Shopify Enabled:', chatbot.shopifyEnabled);
      console.log('[E-commerce Config DEBUG] Shopify Store URL:', chatbot.shopifyStoreUrl || 'NOT SET');
      console.log('[E-commerce Config DEBUG] Shopify Token:', chatbot.shopifyStorefrontAccessToken ? '***' + chatbot.shopifyStorefrontAccessToken.slice(-4) : 'NOT SET');
      console.log('========================================');

      // Try WooCommerce first if enabled
      if (chatbot.woocommerceEnabled && chatbot.woocommerceDomain && chatbot.woocommerceUsername && chatbot.woocommerceAppPassword) {
        productSearchAttempted = true;
        console.log('[WooCommerce DEBUG] Product search enabled, analyzing message:', message);
        // AI extracts keyword from user message and searches if it's a product query
        // Use the chatbot's selected AI model for keyword extraction
        // Pass conversation history to help AI detect if this is a follow-up or new product query
        productContext = await getChatbotProducts(
          chatbot.woocommerceDomain,
          chatbot.woocommerceUsername,
          chatbot.woocommerceAppPassword,
          message,
          chatbot.woocommerceEnabled,
          openai, // Pass OpenAI instance for keyword extraction
          chatbot.aiModel, // Pass chatbot's AI model
          genAI, // Pass Gemini instance for keyword extraction
          validHistory // Pass conversation history for context
        );

        if (productContext) {
          console.log('[WooCommerce DEBUG] ✅ Product context generated, length:', productContext.length);
        } else {
          console.log('[WooCommerce DEBUG] ❌ No product context - products not found or not a product query');
        }
      }

      // CRITICAL DEBUG: Check if Shopify should be triggered
      console.log('========================================');
      console.log('[Shopify Check DEBUG] Checking if Shopify search should be triggered...');
      console.log('[Shopify Check DEBUG] productContext exists?', !!productContext);
      console.log('[Shopify Check DEBUG] productContext length:', productContext?.length || 0);
      console.log('[Shopify Check DEBUG] Shopify Enabled:', chatbot.shopifyEnabled);
      console.log('[Shopify Check DEBUG] Shopify Store URL:', chatbot.shopifyStoreUrl || 'NOT SET');
      console.log('[Shopify Check DEBUG] Shopify Token:', chatbot.shopifyStorefrontAccessToken ? '***' + chatbot.shopifyStorefrontAccessToken.slice(-4) : 'NOT SET');
      console.log('[Shopify Check DEBUG] Is Order Query:', isOrderQuery);
      console.log('[Shopify Check DEBUG] Should trigger?', (!productContext || productContext.length === 0) && chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyStorefrontAccessToken && !isOrderQuery);
      console.log('========================================');

      // Try Shopify if WooCommerce didn't find products or if Shopify is enabled
      // Use the SAME logic as WooCommerce - use getChatbotShopifyProducts function
      if ((!productContext || productContext.length === 0) && chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyStorefrontAccessToken && !isOrderQuery) {
        productSearchAttempted = true;
        console.log('[Shopify DEBUG] Product search enabled, analyzing message:', message);
        // AI extracts keyword from user message and searches if it's a product query
        // Use the chatbot's selected AI model for keyword extraction
        // Pass conversation history to help AI detect if this is a follow-up or new product query
        const { getChatbotShopifyProducts } = await import('@/lib/store-cart');

        console.log('[Shopify DEBUG] 🚀 Calling getChatbotShopifyProducts...');
        const shopifyResult = await getChatbotShopifyProducts(
          chatbot.shopifyStoreUrl,
          chatbot.shopifyStorefrontAccessToken,
          message,
          chatbot.shopifyEnabled,
          openai, // Pass OpenAI instance for keyword extraction
          chatbot.aiModel, // Pass chatbot's AI model
          genAI, // Pass Gemini instance for keyword extraction
          validHistory // Pass conversation history for context
        );

        console.log('========================================');
        console.log('[Shopify DEBUG] 📦 SHOPIFY RESULT RECEIVED');
        console.log('[Shopify DEBUG] Result context length:', shopifyResult.context?.length || 0);
        console.log('[Shopify DEBUG] Result products count:', shopifyResult.products?.length || 0);
        console.log('[Shopify DEBUG] Full Result:', JSON.stringify(shopifyResult, null, 2));
        console.log('========================================');

        productContext = shopifyResult.context;

        if (productContext) {
          console.log('[Shopify DEBUG] ✅ Product context generated, length:', productContext.length);
          console.log('[Shopify DEBUG] Context preview:', productContext.substring(0, 500));

          // Store products for direct JSON response (bypass AI) - same as WooCommerce pattern
          if (shopifyResult.products && shopifyResult.products.length > 0) {
            directProductsFromAI = shopifyResult.products;
            console.log('[Shopify DEBUG] ✅ Products ready for widget display:', shopifyResult.products.length);
            console.log('[Shopify DEBUG] First product:', JSON.stringify(shopifyResult.products[0], null, 2));
          } else {
            console.log('[Shopify DEBUG] ⚠️ No products in result');
          }
        } else {
          console.log('[Shopify DEBUG] ❌ No product context - products not found or not a product query');
        }
      }
    } else if (isOrderQuery) {
      console.log('[E-commerce DEBUG] ⏭️ Skipping product search - order query detected');
    }

    // Build OpenAI messages (optimized)
    // Minimal system prompt for sentiment analysis
    let productWarning = '';
    if (productSearchAttempted && !productContext) {
      productWarning = '\n\n⚠️ IMPORTANT: A product search was attempted but NO PRODUCTS WERE FOUND in the store database. DO NOT make up or invent products. Tell the customer that you could not find the product they are looking for, and suggest they try different keywords or contact support for assistance. NEVER recommend products that do not exist in the store.';
    }

    let productInstruction = '';
    // CRITICAL: If we have direct products from Shopify/WooCommerce, skip AI formatting
    // We'll send products directly to frontend in JSON format
    const hasDirectProducts = directProductsFromAI && directProductsFromAI.length > 0;

    console.log('[Product Instruction DEBUG] hasDirectProducts:', hasDirectProducts);
    console.log('[Product Instruction DEBUG] directProductsFromAI count:', directProductsFromAI?.length || 0);
    console.log('[Product Instruction DEBUG] productContext exists:', !!productContext);

    // If we have direct products, don't send product context to AI - just send a simple message
    if (hasDirectProducts) {
      console.log('[Product Instruction DEBUG] ✅ Skipping AI product formatting - using direct products');
      // Replace product context with simple message
      productContext = '\n\n✅ Products have been found and will be displayed to the customer automatically. Just provide a friendly 1-2 sentence message like "I found these products for you:" or "Here are the snowboard products:"\n';
    } else if (productContext && productContext.includes('STORE PRODUCTS')) {
      productInstruction = '\n\n🚨🚨🚨 CRITICAL: PRODUCTS FOUND - YOU MUST RETURN JSON FORMAT 🚨🚨🚨\n';
      productInstruction += 'Products have been found in the store database above. Your response MUST be a valid JSON object with this EXACT structure:\n\n';
      productInstruction += '{\n';
      productInstruction += '  "message": "Friendly 1-2 sentence message about the products found",\n';
      productInstruction += '  "products": [\n';
      productInstruction += '    {\n';
      productInstruction += '      "name": "EXACT product name from the list above",\n';
      productInstruction += '      "image": "EXACT image URL from the list above (or "No image" if not available)",\n';
      productInstruction += '      "price": "EXACT price from the list above",\n';
      productInstruction += '      "stock": "EXACT stock status from the list above (In Stock or Out of Stock)",\n';
      productInstruction += '      "description": "Description from the list above (can be shortened to 100 chars max)",\n';
      productInstruction += '      "link": "EXACT permalink URL from the list above"\n';
      productInstruction += '    },\n';
      productInstruction += '    {\n';
      productInstruction += '      "name": "Second product name from list",\n';
      productInstruction += '      "image": "Second product image URL",\n';
      productInstruction += '      "price": "Second product price",\n';
      productInstruction += '      "stock": "Second product stock status",\n';
      productInstruction += '      "description": "Second product description",\n';
      productInstruction += '      "link": "Second product permalink"\n';
      productInstruction += '    }\n';
      productInstruction += '  ]\n';
      productInstruction += '}\n\n';
      productInstruction += '⚠️ MANDATORY RULES:\n';
      productInstruction += '1. You MUST return ONLY valid JSON - no markdown, no code blocks, just pure JSON\n';
      productInstruction += '2. You MUST include ALL products from the list above in the "products" array\n';
      productInstruction += '3. The "message" field should be a friendly 1-2 sentence introduction\n';
      productInstruction += '4. Copy EXACT values from the product list above (name, image, price, stock, description, link)\n';
      productInstruction += '5. DO NOT ask questions - just show the products\n';
      productInstruction += '6. DO NOT use markdown format [PRODUCT_IMAGE:...] - ONLY JSON\n';
      productInstruction += '7. The JSON must be valid and parseable - no syntax errors\n';
      productInstruction += '8. If image is "No image" in the list, use "No image" as the value\n';
      productInstruction += '9. If price is "0" or empty, use the exact value from the list\n\n';
      productInstruction += 'EXAMPLE VALID RESPONSE:\n';
      productInstruction += '{\n';
      productInstruction += '  "message": "I found these products for you:",\n';
      productInstruction += '  "products": [\n';
      productInstruction += '    {\n';
      productInstruction += '      "name": "Erkek kazak",\n';
      productInstruction += '      "image": "https://example.com/image.jpg",\n';
      productInstruction += '      "price": "299.99 TL",\n';
      productInstruction += '      "stock": "In Stock",\n';
      productInstruction += '      "description": "High quality men sweater",\n';
      productInstruction += '      "link": "https://store.com/product/kazak"\n';
      productInstruction += '    }\n';
      productInstruction += '  ]\n';
      productInstruction += '}\n';
    }

    // Order tracking instruction
    let orderInstruction = '';
    if (orderContext && orderContext.includes('ORDER INFORMATION')) {
      // Check if we have direct orders from WooCommerce (JSON format - no need for ORDERSTART)
      if (directOrdersFromWooCommerce.length > 0 || directOrdersFromShopify.length > 0) {
        orderInstruction = '\n\n✅ ORDER INFORMATION FOUND - RESPOND FRIENDLY\n';
        orderInstruction += 'Order information has been found in the database and will be displayed automatically.\n';
        orderInstruction += 'Your response MUST:\n';
        orderInstruction += '1. Write a friendly, short message (1-2 sentences) confirming you found the order.\n';
        orderInstruction += '2. Example: "Merhaba! Siparişinizle ilgili bilgileri buldum. İşte detaylar:" or "Hello! I found your order information. Here are the details:"\n';
        orderInstruction += '3. DO NOT include order details in your text - they will be displayed automatically in a card format.\n';
        orderInstruction += '4. DO NOT say "Sorry, I cannot respond" - you HAVE the order information.\n';
        orderInstruction += '5. DO NOT use [ORDERSTART] format - order information is already in JSON format.\n';
        orderInstruction += '6. Keep your response SHORT and FRIENDLY (1-2 sentences max).\n';
      } else {
        // Fallback: Old format with ORDERSTART (for backward compatibility)
        orderInstruction = '\n\n🚨 CRITICAL: ORDER INFORMATION FOUND - DISPLAY IMMEDIATELY 🚨\n';
        orderInstruction += 'Order information has been found in the database and is listed above. Your response MUST:\n';
        orderInstruction += '1. START your response by confirming you found the order (e.g., "I found your order information:" or "Here are your order details:")\n';
        orderInstruction += '2. IMMEDIATELY display ALL order information from above in the following EXACT structured format:\n\n';
        orderInstruction += '[ORDERSTART]\n';
        orderInstruction += 'ORDERNUMBER: Order number from above\n';
        orderInstruction += 'STATUS: Order status from above\n';
        orderInstruction += 'DATE: Order date from above\n';
        orderInstruction += 'TOTAL: Total amount from above\n';
        orderInstruction += 'PAYMENT: Payment method (if available)\n';
        orderInstruction += 'TRACKING: Tracking number (if available, or "Not available yet")\n';
        orderInstruction += 'DELIVERY: Estimated delivery date (if available, or "Will be updated soon")\n';
        orderInstruction += 'ITEMS:\n';
        orderInstruction += '- Product Name xQuantity (Total Price)\n';
        orderInstruction += '[ORDER_END]\n\n';
        orderInstruction += '3. ⚠️ CRITICAL RULES:\n';
        orderInstruction += '   - You MUST use [ORDERSTART] and [ORDER_END] tags.\n';
        orderInstruction += '   - COPY data EXACTLY from the order information above.\n';
        orderInstruction += '   - DO NOT say "I cannot help" or "I cannot respond".\n';
        orderInstruction += '4. After the [ORDER_END] block, provide a brief, friendly summary (1-2 sentences).\n';
      }
    } else if (orderContext && orderContext.includes('ORDER TRACKING REQUEST')) {
      orderInstruction = '\n\nThe customer is asking about their order but did not provide order number or email. Ask them politely to provide their order number or email address so you can help them.';
    }

    // Cart instruction for Shopify
    let cartInstruction = '';
    if (chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyStorefrontAccessToken) {
      cartInstruction = '\n\n🛒 SHOPIFY CART FEATURE ENABLED\n';
      cartInstruction += 'This store has Shopify cart integration. When customers want to add products to cart:\n';
      cartInstruction += '1. Products displayed to customers have an "Add to Cart" button automatically.\n';
      cartInstruction += '2. You do NOT need to mention cart functionality - the button handles it.\n';
      cartInstruction += '3. When customers ask about their cart or checkout (e.g., "sepeti görüntüle", "sepetimi göster", "sepetim", "show my cart", "view cart", "my cart", "what\'s in my cart", "Current cart", "Complete checkout", "Checkout", "Ödemeyi tamamla", "Satın al"), you MUST respond with the exact text: [SHOW_CART] followed by a friendly message.\n';
      cartInstruction += '   Examples:\n';
      cartInstruction += '   - "[SHOW_CART] Here is your cart:"\n';
      cartInstruction += '   - "[SHOW_CART] Sepetiniz:"\n';
      cartInstruction += '   - "[SHOW_CART] Your cart items:"\n';
      cartInstruction += '4. The [SHOW_CART] tag MUST be at the beginning of your response and will trigger the widget to display the cart automatically.\n';
      cartInstruction += '5. Cart is managed automatically - customers can add items by clicking the button on product cards.\n';
      cartInstruction += '6. Each product card shows: Product name, price, stock status, and "Add to Cart" button (if in stock).\n';
      cartInstruction += '7. After adding to cart, a cart summary will appear showing all items and total price.\n';
      cartInstruction += '8. DO NOT try to add products to cart yourself - the widget handles this automatically.\n';
    }

    const systemPrompt = sentimentAnalysis
      ? "You are a sentiment analysis tool. Respond ONLY with JSON."
      : languageInstruction + (chatbot.aiInstructions || "You are a helpful customer support assistant.") + knowledgeContext + productContext + productWarning + productInstruction + orderContext + orderInstruction + cartInstruction + conversationEndingInstruction;

    const openaiMessages: any[] = [
      {
        role: "system",
        content: systemPrompt,
      },
    ];

    // Add only valid history (already formatted)
    openaiMessages.push(...validHistory);

    // Extract PDF text if PDF URL is provided
    let pdfText = '';
    let pdfPageCount = 0;
    let pdfFileSize = 0;

    if (pdfUrl) {
      try {
        const pdfData = await extractTextFromPDF(pdfUrl);
        pdfText = pdfData.text;
        pdfPageCount = pdfData.pageCount;
        pdfFileSize = pdfData.fileSize;

        console.log('PDF extracted:', {
          textLength: pdfText.length,
          pageCount: pdfPageCount,
          fileSize: Math.round(pdfFileSize / 1024) + 'KB'
        });

        if (!pdfText || pdfText.trim().length === 0) {
          const response = NextResponse.json(
            { error: "Text could not be extracted from PDF file. The file may be empty or image-based." },
            { status: 400 }
          );
          return handleCorsWithChatbot(response, request, chatbotId);
        }

        // Token-optimized processing for customer support
        pdfText = processPDFTextForSupport(pdfText, pdfPageCount);
        console.log('PDF processed for support, final length:', pdfText.length);
      } catch (error: any) {
        console.error('PDF extraction error:', error);
        const response = NextResponse.json(
          { error: error.message || "PDF analysis failed" },
          { status: 400 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    }

    // Add current user message (with image or PDF if provided)
    if (imageUrl) {
      // For OpenAI vision models
      if (!chatbot.aiModel.startsWith("gemini-")) {
        // Check if model supports vision (gpt-4, gpt-5, etc. - most modern models support vision)
        const visionModels = [
          'gpt-4-vision-preview', 'gpt-4o', 'gpt-4-turbo', 'gpt-4o-mini',
          'gpt-5', 'gpt-5-turbo', 'gpt-5o', 'gpt-5o-mini',
          'o1', 'o1-preview', 'o1-mini'
        ];
        const supportsVision = visionModels.some(vm => chatbot.aiModel.includes(vm)) ||
          chatbot.aiModel.startsWith('gpt-4') ||
          chatbot.aiModel.startsWith('gpt-5');

        if (supportsVision) {
          // Get full image URL
          const fullImageUrl = imageUrl.startsWith('http') ? imageUrl : `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${imageUrl}`;

          openaiMessages.push({
            role: "user",
            content: [
              { type: "text", text: message || "Can you analyze this image?" },
              {
                type: "image_url",
                image_url: {
                  url: fullImageUrl,
                },
              },
            ],
          });
        } else {
          // Model doesn't support vision, just send text with image URL
          openaiMessages.push({
            role: "user",
            content: `${message || "Can you analyze this image?"}\n\n[Image: ${imageUrl}]`,
          });
        }
      } else {
        // Gemini models natively support images - no special handling needed in message format
        // Image will be sent separately in Gemini section
        openaiMessages.push({
          role: "user",
          content: message || "Can you analyze this image?",
        });
      }
    } else if (pdfUrl && pdfText) {
      // Create message for PDF analysis - Customer Support optimized
      const pdfInfo = pdfPageCount > 0
        ? ` (${pdfPageCount} pages, ${Math.round(pdfFileSize / 1024)}KB)`
        : '';

      const pdfAnalysisPrompt = message || `Can you analyze this PDF file${pdfInfo}? Please provide important points, main headings, and summary information.`;

      // PDF text is already optimized with processPDFTextForSupport
      const fullPdfMessage = `${pdfAnalysisPrompt}\n\n--- PDF Content Start ---\n${pdfText}\n--- PDF Content End ---`;

      console.log('Preparing PDF message for OpenAI, text length:', pdfText.length, 'pages:', pdfPageCount);

      openaiMessages.push({
        role: "user",
        content: fullPdfMessage,
      });
    } else {
      openaiMessages.push({
        role: "user",
        content: message,
      });
    }

    let aiResponse = "";

    // Check if products or orders were found (for both Gemini and OpenAI)
    const hasProducts = productContext && productContext.includes('STORE PRODUCTS');
    const hasOrders = orderContext && orderContext.includes('ORDER INFORMATION');

    // For Gemini models
    if (chatbot.aiModel.startsWith("gemini-")) {
      try {
        // Gemini 2.5 Flash support: gemini-2.5-flash, gemini-1.5-flash, etc.
        // Build system instruction with priority warnings
        let priorityWarning = '';
        if (hasOrders) {
          priorityWarning = '\n\n🚨🚨🚨 HIGHEST PRIORITY: ORDER INFORMATION IS AVAILABLE 🚨🚨🚨\n';
          priorityWarning += 'You MUST respond. Order information is provided above. DO NOT say "Sorry, I cannot respond".\n';
          priorityWarning += 'Just write a friendly 1-2 sentence confirmation message. The order details will be shown automatically.\n\n';
        } else if (hasProducts) {
          priorityWarning = '\n\n🚨🚨🚨 HIGHEST PRIORITY: PRODUCTS ARE AVAILABLE 🚨🚨🚨\n';
          priorityWarning += 'You MUST respond with JSON format. Products are provided above. DO NOT say "Sorry, I cannot respond".\n\n';
        }

        const geminiSystemInstruction = sentimentAnalysis
          ? "You are a sentiment analysis tool. Respond ONLY with JSON."
          : priorityWarning + languageInstruction + (chatbot.aiInstructions || "You are a helpful customer support assistant.") + knowledgeContext + productContext + productWarning + productInstruction + orderContext + orderInstruction + cartInstruction + conversationEndingInstruction + (!sentimentAnalysis ? `

HUMAN AGENT REQUEST DETECTION:
- If the customer requests to speak with a human agent, real person, live support, or human representative, add the tag [HUMAN_AGENT_REQUESTED] at the very end of your response.
- Examples: "I want to talk to a real person", "Can I speak with a human?", "I need human support", "Connect me to an agent"
- When you add this tag, let the customer know that you're connecting them to a human agent who will assist them shortly.

LEAD CAPTURE DETECTION:
- If the customer provides contact information (email, phone, company name, or shows interest in products/services), add the tag [LEAD_CAPTURED] at the very end of your response.
- Examples of when to add [LEAD_CAPTURED]:
  - Customer provides email: "my email is john@example.com"
  - Customer provides phone: "call me at 555-1234"
  - Customer mentions company: "I work at Acme Corp"
  - Customer shows purchase interest: "I want to buy", "I'm interested in pricing", "Tell me about your products"
  - Customer asks for quote or demo: "Can I get a quote?", "I'd like a demo"
- When you add this tag, continue the conversation naturally. The system will automatically capture the lead information.` : '');

        // Define tools for Gemini function calling (Shopify order tracking)
        const geminiTools: any[] = [];

        if (chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyAdminApiToken && !sentimentAnalysis) {
          geminiTools.push({
            functionDeclarations: [{
              name: "trackShopifyOrder",
              description: "Track customer orders from Shopify store by email address or order number. Use this when customer asks about their order status, tracking, or wants to check their orders.",
              parameters: {
                type: "OBJECT",
                properties: {
                  email: {
                    type: "STRING",
                    description: "Customer's email address to search for orders (optional if orderNumber provided)"
                  },
                  orderNumber: {
                    type: "STRING",
                    description: "Specific order number to search for (optional if email provided)"
                  }
                },
                required: []
              }
            }]
          });
        }

        if (!sentimentAnalysis) {
          geminiTools.push({
            functionDeclarations: [{
              name: "create_return_ticket",
              description: "Creates a product return ticket. Call this when the customer explicitly asks to return or cancel a product. IMPORTANT: If there are customer orders in the context, you MUST first list the products from their past orders and ask them specifically which product they want to return BEFORE calling this tool. Since you already know the conversation context, you ONLY need to ask for the Product Name and the Return Reason. DO NOT ask for their name and email.",
              parameters: {
                type: "OBJECT",
                properties: {
                  customerName: {
                    type: "STRING",
                    description: "Customer's full name (Optional, system will auto-fill)"
                  },
                  customerEmail: {
                    type: "STRING",
                    description: "Customer's email address (Optional, system will auto-fill)"
                  },
                  productName: {
                    type: "STRING",
                    description: "Name of the product to return"
                  },
                  returnReason: {
                    type: "STRING",
                    description: "Customer's reason for returning"
                  }
                },
                required: ["productName", "returnReason"]
              }
            }]
          });
        }

        const model = genAI.getGenerativeModel({
          model: chatbot.aiModel,
          systemInstruction: geminiSystemInstruction,
          ...(geminiTools.length > 0 ? { tools: geminiTools } : {})
        });

        // Message format for Gemini (optimized: use validHistory)
        // Ensure first message is from user (Gemini requirement)
        let geminiHistory = validHistory.map((msg) => ({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.content }],
        }));

        if (geminiHistory.length > 0 && geminiHistory[0].role === "model") {
          const firstUserIndex = geminiHistory.findIndex(msg => msg.role === "user");
          if (firstUserIndex > 0) {
            geminiHistory = geminiHistory.slice(firstUserIndex);
            console.log("Warning: Removed leading model messages for Gemini compatibility");
          } else {
            geminiHistory = [];
            console.log("Warning: No user messages in history, starting fresh for Gemini");
          }
        }

        if (geminiHistory.length > 0 && geminiHistory[0].role === "model") {
          geminiHistory = [];
          console.log("Warning: First message is still model, clearing history for Gemini");
        }

        // Higher token limit for PDF analysis, product search, or order tracking
        const maxOutputTokens = pdfUrl && pdfText
          ? 4000  // Sufficient tokens for PDF analysis
          : hasProducts
            ? 2000  // Sufficient tokens for product JSON response
            : hasOrders
              ? 1500  // Sufficient tokens for order information response
              : (sentimentAnalysis ? 100 : 1000);

        // For product search, force JSON response format
        const generationConfig: any = {
          temperature: sentimentAnalysis ? 0.3 : 0.7, // More deterministic for sentiment
          maxOutputTokens: maxOutputTokens,
        };

        // If products found, force JSON response format for Gemini
        if (hasProducts && !sentimentAnalysis) {
          generationConfig.responseMimeType = 'application/json';
        }

        const chat = model.startChat({
          history: geminiHistory.length > 0 ? geminiHistory : undefined,
          generationConfig: generationConfig,
        });

        // For Gemini, if imageUrl or pdfUrl is provided, handle it
        if (imageUrl) {
          try {
            let imageBase64: string;
            let contentType: string = 'image/jpeg';

            // Try to read from local file system first (if it's a local path)
            if (imageUrl.startsWith('/uploads/')) {
              try {
                const fs = await import('fs/promises');
                const path = await import('path');
                const imagePath = path.join(process.cwd(), 'public', imageUrl);
                const imageBuffer = await fs.readFile(imagePath);
                imageBase64 = imageBuffer.toString('base64');

                // Detect MIME type from file extension
                const ext = imageUrl.split('.').pop()?.toLowerCase();
                const mimeTypes: Record<string, string> = {
                  'jpg': 'image/jpeg',
                  'jpeg': 'image/jpeg',
                  'png': 'image/png',
                  'gif': 'image/gif',
                  'webp': 'image/webp',
                };
                contentType = mimeTypes[ext || ''] || 'image/jpeg';
              } catch (fsError) {
                // Fallback to HTTP fetch
                const fullImageUrl = imageUrl.startsWith('http') ? imageUrl : `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${imageUrl}`;
                const imageResponse = await fetch(fullImageUrl);
                if (!imageResponse.ok) {
                  throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
                }
                const imageBuffer = await imageResponse.arrayBuffer();
                imageBase64 = Buffer.from(imageBuffer).toString('base64');
                contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
              }
            } else {
              // HTTP URL, fetch it
              const fullImageUrl = imageUrl.startsWith('http') ? imageUrl : `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${imageUrl}`;
              const imageResponse = await fetch(fullImageUrl);
              if (!imageResponse.ok) {
                throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
              }
              const imageBuffer = await imageResponse.arrayBuffer();
              imageBase64 = Buffer.from(imageBuffer).toString('base64');
              contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
            }

            const imageMessage = message || "Can you analyze this image?";

            // Gemini requires base64 encoded images with inlineData
            const result = await chat.sendMessage([
              { text: imageMessage },
              {
                inlineData: {
                  data: imageBase64,
                  mimeType: contentType,
                },
              },
            ]);
            aiResponse = result.response.text() || "Sorry, I cannot analyze the image.";
          } catch (imageError: any) {
            console.error("Gemini image processing error:", imageError);
            // Fallback to text-only
            const result = await chat.sendMessage(message || "Can you analyze this image?");
            aiResponse = result.response.text() || "Sorry, I cannot analyze the image.";
          }
        } else if (pdfUrl && pdfText) {
          // Send to Gemini for PDF analysis - Token optimized
          try {
            const pdfInfo = pdfPageCount > 0
              ? ` (${pdfPageCount} pages, ${Math.round(pdfFileSize / 1024)}KB)`
              : '';

            const pdfAnalysisPrompt = message || `Can you analyze this PDF file${pdfInfo}? Please provide important points, main headings, and summary information.`;

            // PDF text is already optimized with processPDFTextForSupport
            const fullPdfMessage = `${pdfAnalysisPrompt}\n\n--- PDF Content Start ---\n${pdfText}\n--- PDF Content End ---`;

            console.log('Sending PDF to Gemini, text length:', pdfText.length, 'pages:', pdfPageCount);
            console.log('PDF message preview (first 500 chars):', fullPdfMessage.substring(0, 500));

            const result = await chat.sendMessage(fullPdfMessage);
            const responseText = result.response.text();

            console.log('Gemini response received, length:', responseText?.length || 0);

            if (!responseText || responseText.trim().length === 0) {
              console.error('Gemini returned empty response for PDF');
              // Retry with shorter content
              const shortPdfMessage = `${pdfAnalysisPrompt}\n\nPDF content is being analyzed... (${pdfPageCount} pages)`;
              const retryResult = await chat.sendMessage(shortPdfMessage);
              aiResponse = retryResult.response.text() || "PDF was analyzed but a detailed response could not be generated. The PDF content may be too long.";
            } else {
              aiResponse = responseText;
            }
          } catch (pdfError: any) {
            console.error('Error sending PDF to Gemini:', pdfError);
            console.error('Error details:', {
              message: pdfError.message,
              stack: pdfError.stack,
              name: pdfError.name
            });
            aiResponse = `An error occurred during PDF analysis: ${pdfError.message || 'Unknown error'}. The PDF may be too long or the format may not be supported.`;
          }
        } else {
          const result = await chat.sendMessage(message);

          // Check if Gemini called a function
          const functionCall = result.response.functionCalls()?.[0];

          if (functionCall && functionCall.name === 'create_return_ticket') {
            console.log('[Gemini Tool] AI called create_return_ticket');
            try {
              const args = functionCall.args as any;
              const customerName = args?.customerName || conversationCustomerName || "Unknown Customer";
              const customerEmail = args?.customerEmail || conversationCustomerEmail || "unknown@example.com";
              const { productName, returnReason } = args;

              const ticket = await prisma.chatbotTicket.create({
                data: {
                  chatbotId,
                  name: customerName,
                  email: customerEmail,
                  subject: `Product Return: ${productName}`,
                  description: `Return Request for ${productName}.\nReason: ${returnReason}`,
                  status: 'OPEN',
                  priority: 'HIGH'
                }
              });

              const { sendReturnTicketEmail } = await import('@/lib/email');
              try {
                await sendReturnTicketEmail(customerEmail, customerName, ticket.id, productName, returnReason, chatbotId);
              } catch (e) { console.error('Email send failed', e); }

              const { getSiteSettings } = await import('@/lib/site-settings');
              const siteSettings = await getSiteSettings();
              const appUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
              const queryParams = new URLSearchParams({
                chatbot: chatbotId,
                email: customerEmail,
                name: customerName
              }).toString();

              const functionResponse = {
                name: 'create_return_ticket',
                response: {
                  success: true,
                  ticketId: ticket.id,
                  message: `Return ticket created successfully. The customer will receive an email confirmation. Provide this ticket link to the customer: ${appUrl}/my-tickets?${queryParams}`
                }
              };

              const followUpResult = await chat.sendMessage([{
                functionResponse: functionResponse
              }]);

              aiResponse = followUpResult.response.text() || "Your return request has been submitted successfully.";
            } catch (error: any) {
              console.error('[Gemini Tool] Error:', error);
              aiResponse = "I encountered an error while processing your return request. Please try again.";
            }
          } else if (functionCall && functionCall.name === 'trackShopifyOrder') {
            console.log('[Gemini Tool] AI called trackShopifyOrder');

            try {
              const args = functionCall.args as any;
              const email = args.email;
              const orderNumber = args.orderNumber;

              console.log('[Gemini Tool] Search params - Email:', email, 'Order Number:', orderNumber);

              // Import Shopify functions
              const { getShopifyCustomerOrders, formatShopifyOrdersForWidget } = await import('@/lib/store-cart');

              let ordersResult;
              let searchQuery = '';

              // Determine search method
              if (orderNumber) {
                // Search by order number (name field in Shopify)
                searchQuery = `name:#${orderNumber}`;
                console.log('[Gemini Tool] Searching by order number:', orderNumber);
              } else if (email) {
                // Search by email
                searchQuery = `email:${email}`;
                console.log('[Gemini Tool] Searching by email:', email);
              } else {
                throw new Error('Either email or orderNumber must be provided');
              }

              // Get orders from Shopify using the search query
              ordersResult = await getShopifyCustomerOrders(
                chatbot.shopifyStoreUrl!,
                chatbot.shopifyAdminApiToken!,
                email, // Pass email (can be undefined)
                5,
                orderNumber // Pass order number (can be undefined)
              );

              if (ordersResult.orders && ordersResult.orders.length > 0) {
                console.log('[Gemini Tool] ✅ Found', ordersResult.orders.length, 'orders');

                // Format orders for widget
                const formattedOrders = formatShopifyOrdersForWidget(ordersResult.orders);
                directOrdersFromShopify.push(...formattedOrders);

                // Send function response back to Gemini
                const functionResponse = {
                  name: 'trackShopifyOrder',
                  response: {
                    success: true,
                    orderCount: ordersResult.orders.length,
                    message: `Found ${ordersResult.orders.length} order(s). Orders will be displayed to customer automatically.`
                  }
                };

                // Get AI's friendly response
                const followUpResult = await chat.sendMessage([{
                  functionResponse: functionResponse
                }]);

                aiResponse = followUpResult.response.text() || "I found your orders!";

              } else {
                console.log('[Gemini Tool] ❌ No orders found');

                const functionResponse = {
                  name: 'trackShopifyOrder',
                  response: {
                    success: false,
                    orderCount: 0,
                    message: orderNumber
                      ? `No order found with number ${orderNumber}`
                      : `No orders found for ${email}`
                  }
                };

                const followUpResult = await chat.sendMessage([{
                  functionResponse: functionResponse
                }]);

                aiResponse = followUpResult.response.text() ||
                  (orderNumber
                    ? `I couldn't find order #${orderNumber}. Please check the order number.`
                    : `I couldn't find any orders for ${email}. Please check the email address.`);
              }
            } catch (error: any) {
              console.error('[Gemini Tool] Error:', error);
              aiResponse = "I encountered an error while searching for your orders. Please try again.";
            }
          } else {
            // No function call, check for regular response
            let responseText = result.response.text() || "Sorry, I cannot respond.";

            // If products were found and response is JSON format, parse it
            if (hasProducts && generationConfig.responseMimeType === 'application/json') {
              try {
                const jsonResponse = JSON.parse(responseText);
                if (jsonResponse.products && Array.isArray(jsonResponse.products)) {
                  // Store products directly for backend response
                  directProductsFromAI = jsonResponse.products;
                  // Extract message for display
                  const messageText = jsonResponse.message || "I found these products for you:";
                  // Format response as: message + JSON code block (for widget parsing)
                  aiResponse = messageText + '\n\n```json\n' + JSON.stringify({ products: jsonResponse.products }, null, 2) + '\n```';
                  console.log('[Gemini JSON Response] Parsed products directly:', jsonResponse.products.length);
                } else {
                  aiResponse = responseText;
                }
              } catch (parseError) {
                console.error('[Gemini JSON Response] Failed to parse JSON response:', parseError);
                // If JSON parse fails, use text as is
                aiResponse = responseText;
              }
            } else {
              aiResponse = responseText;
            }
          }
        }
      } catch (geminiError: any) {
        // OpenAI fallback is disabled by request; surface the Gemini error
        throw geminiError;
      }
    }
    // For OpenAI models
    else {
      try {
        // Increase max_tokens for PDF (PDF content may be long)
        const maxTokens = pdfUrl && pdfText ? 4000 : (sentimentAnalysis ? 100 : 1000);

        console.log('Sending to OpenAI, model:', chatbot.aiModel, 'max_tokens:', maxTokens, 'messages count:', openaiMessages.length);
        if (pdfUrl) {
          console.log('PDF message length:', openaiMessages[openaiMessages.length - 1]?.content?.length || 0);
        }

        // Define tools for function calling (Shopify order tracking)
        const tools: any[] = [];

        // Add Shopify order tracking tool if enabled
        if (chatbot.shopifyEnabled && chatbot.shopifyStoreUrl && chatbot.shopifyAdminApiToken) {
          tools.push({
            type: "function",
            function: {
              name: "trackShopifyOrder",
              description: "Track customer orders from Shopify store by email address or order number. Use this when customer asks about their order status, tracking, or wants to check their orders.",
              parameters: {
                type: "object",
                properties: {
                  email: {
                    type: "string",
                    description: "Customer's email address to search for orders (optional if orderNumber provided)"
                  },
                  orderNumber: {
                    type: "string",
                    description: "Specific order number to search for (optional if email provided)"
                  }
                },
                required: []
              }
            }
          });
        }

        if (!sentimentAnalysis) {
          tools.push({
            type: "function",
            function: {
              name: "create_return_ticket",
              description: "Creates a product return ticket. Call this when the customer explicitly asks to return or cancel a product. IMPORTANT: If there are customer orders in the context, you MUST first list the products from their past orders and ask them specifically which product they want to return BEFORE calling this tool. Since you already know the conversation context, you ONLY need to ask for the Product Name and the Return Reason. DO NOT ask for their name and email.",
              parameters: {
                type: "object",
                properties: {
                  customerName: {
                    type: "string",
                    description: "Customer's full name (Optional, system will auto-fill)"
                  },
                  customerEmail: {
                    type: "string",
                    description: "Customer's email address (Optional, system will auto-fill)"
                  },
                  productName: {
                    type: "string",
                    description: "Name of the product to return"
                  },
                  returnReason: {
                    type: "string",
                    description: "Customer's reason for returning"
                  }
                },
                required: ["productName", "returnReason"]
              }
            }
          });
        }

        const completion = await openai.chat.completions.create({
          model: chatbot.aiModel,
          messages: openaiMessages,
          temperature: sentimentAnalysis ? 0.3 : 0.7, // More deterministic for sentiment
          max_tokens: maxTokens,
          ...(tools.length > 0 && !sentimentAnalysis ? { tools, tool_choice: "auto" } : {})
        });

        // Check if AI wants to call a tool
        const responseMessage = completion.choices[0]?.message;

        if (responseMessage?.tool_calls && responseMessage.tool_calls.length > 0) {
          console.log('[Tool Call] AI requested tool calls:', responseMessage.tool_calls.length);

          // Handle each tool call
          for (const toolCall of responseMessage.tool_calls) {
            if (toolCall.function.name === 'create_return_ticket') {
              console.log('[OpenAI Tool] AI called create_return_ticket');
              try {
                const args = JSON.parse(toolCall.function.arguments);
                const customerName = args.customerName || conversationCustomerName || "Unknown Customer";
                const customerEmail = args.customerEmail || conversationCustomerEmail || "unknown@example.com";
                const { productName, returnReason } = args;

                const ticket = await prisma.chatbotTicket.create({
                  data: {
                    chatbotId,
                    name: customerName,
                    email: customerEmail,
                    subject: `Product Return: ${productName}`,
                    description: `Return Request for ${productName}.\nReason: ${returnReason}`,
                    status: 'OPEN',
                    priority: 'HIGH'
                  }
                });

                const { sendReturnTicketEmail } = await import('@/lib/email');
                try {
                  await sendReturnTicketEmail(customerEmail, customerName, ticket.id, productName, returnReason, chatbotId);
                } catch (e) {
                  console.error('Email send failed', e);
                }

                const { getSiteSettings } = await import('@/lib/site-settings');
                const siteSettings = await getSiteSettings();
                const appUrl = siteSettings.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
                const queryParams = new URLSearchParams({
                  chatbot: chatbotId,
                  email: customerEmail,
                  name: customerName
                }).toString();

                openaiMessages.push({
                  role: "tool",
                  tool_call_id: toolCall.id,
                  name: toolCall.function.name,
                  content: JSON.stringify({
                    success: true,
                    ticketId: ticket.id,
                    message: `Return ticket created successfully. The customer will receive an email confirmation. Provide this ticket link to the customer: ${appUrl}/my-tickets?${queryParams}`
                  })
                });

                const followUpCompletion = await openai.chat.completions.create({
                  model: chatbot.aiModel,
                  messages: openaiMessages
                });

                aiResponse = followUpCompletion.choices[0]?.message.content || "Your return request has been submitted successfully.";

              } catch (error: any) {
                console.error('[OpenAI Tool] create_return_ticket Error:', error);
                openaiMessages.push({
                  role: "tool",
                  tool_call_id: toolCall.id,
                  name: toolCall.function.name,
                  content: JSON.stringify({ error: error.message || "Failed to create return ticket" })
                });

                const followUpCompletion = await openai.chat.completions.create({
                  model: chatbot.aiModel,
                  messages: openaiMessages
                });

                aiResponse = followUpCompletion.choices[0]?.message.content || "I encountered an error while processing your return request.";
              }

            } else if (toolCall.function.name === 'trackShopifyOrder') {
              console.log('[Shopify Tool] AI called trackShopifyOrder');

              try {
                const args = JSON.parse(toolCall.function.arguments);
                const email = args.email;
                const orderNumber = args.orderNumber;

                console.log('[Shopify Tool] Search params - Email:', email, 'Order Number:', orderNumber);

                // Import Shopify functions
                const { getShopifyCustomerOrders, formatShopifyOrdersForWidget } = await import('@/lib/store-cart');

                // Get orders from Shopify
                const ordersResult = await getShopifyCustomerOrders(
                  chatbot.shopifyStoreUrl!,
                  chatbot.shopifyAdminApiToken!,
                  email, // Pass email (can be undefined)
                  5,
                  orderNumber // Pass order number (can be undefined)
                );

                if (ordersResult.orders && ordersResult.orders.length > 0) {
                  console.log('[Shopify Tool] ✅ Found', ordersResult.orders.length, 'orders');

                  // Format orders for widget
                  const formattedOrders = formatShopifyOrdersForWidget(ordersResult.orders);
                  directOrdersFromShopify.push(...formattedOrders);

                  // Add tool response to messages for AI to generate friendly message
                  openaiMessages.push({
                    role: 'assistant',
                    content: null,
                    tool_calls: [toolCall]
                  });

                  openaiMessages.push({
                    role: 'tool',
                    tool_call_id: toolCall.id,
                    content: `Found ${ordersResult.orders.length} order(s). Orders will be displayed to customer automatically. Generate a friendly 1-2 sentence message confirming you found their orders.`
                  });

                  // Get AI's friendly response
                  const followUpCompletion = await openai.chat.completions.create({
                    model: chatbot.aiModel,
                    messages: openaiMessages,
                    temperature: 0.7,
                    max_tokens: 200
                  });

                  aiResponse = followUpCompletion.choices[0]?.message?.content || "I found your orders!";

                } else {
                  console.log('[Shopify Tool] ❌ No orders found');
                  aiResponse = orderNumber
                    ? `I couldn't find order #${orderNumber}. Please check the order number.`
                    : `I couldn't find any orders for ${email}. Please check if the email address is correct or contact support.`;
                }
              } catch (error: any) {
                console.error('[Shopify Tool] Error:', error);
                aiResponse = "I encountered an error while searching for your orders. Please try again or contact support.";
              }
            }
          }
        } else {
          // No tool calls, use regular response
          aiResponse = completion.choices[0]?.message?.content || "";
        }

        console.log('OpenAI response received, length:', aiResponse.length);

        if (!aiResponse || aiResponse.trim().length === 0) {
          if (pdfUrl) {
            console.error('OpenAI returned empty response for PDF');
            aiResponse = "PDF was analyzed but a response could not be generated. The PDF content may be too long or the model could not generate a response. Please try with a shorter PDF.";
          } else {
            aiResponse = "Sorry, I cannot respond.";
          }
        }
      } catch (openaiError: any) {
        console.error('OpenAI error:', openaiError);
        console.error('Error details:', {
          message: openaiError.message,
          status: openaiError.status,
          code: openaiError.code
        });
        if (pdfUrl) {
          aiResponse = `An error occurred during PDF analysis: ${openaiError.message || 'Unknown error'}. The PDF may be too long or the format may not be supported.`;
        } else {
          throw openaiError;
        }
      }
    }

    // Check if conversation should end, human agent is requested, or lead is captured
    let conversationEnded = false;
    let humanAgentRequested = false;
    let leadCaptured = false;
    let cleanResponse = aiResponse;

    // Log AI response for debugging (first 500 chars)
    console.log('[AI Response] Length:', aiResponse?.length || 0);
    console.log('[AI Response] Preview:', aiResponse?.substring(0, 500) || 'Empty');

    // Check for human agent request
    if (!sentimentAnalysis && aiResponse.includes('[HUMAN_AGENT_REQUESTED]')) {
      humanAgentRequested = true;
      cleanResponse = cleanResponse.replace('[HUMAN_AGENT_REQUESTED]', '').trim();

      // Update conversation status to WAITING_CUSTOMER (waiting for human agent)
      if (conversationId) {
        try {
          const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
            include: { chatbot: true },
          });

          if (conversation) {
            await prisma.conversation.update({
              where: { id: conversationId },
              data: { status: 'IN_PROGRESS' },
            });

            console.log(`Human agent requested for conversation: ${conversationId}`);

            // Determine notification recipient: if visitor has an account, notify them; otherwise notify chatbot owner
            let notificationUserId = conversation.chatbot.userId;
            if (conversation.visitorEmail) {
              const visitorUser = await prisma.user.findUnique({
                where: { email: conversation.visitorEmail },
                select: { id: true },
              });
              if (visitorUser) {
                notificationUserId = visitorUser.id;
              }
            }

            // Create notification for user (visitor if registered, otherwise chatbot owner)
            await prisma.notification.create({
              data: {
                userId: notificationUserId,
                type: 'NEW_MESSAGE',
                title: 'Human Agent Requested',
                message: `Customer "${conversation.visitorName || 'Guest'}" requested to speak with a human agent in ${conversation.chatbot.name}`,
                conversationId: conversation.id,
              },
            }).catch((err) => {
              console.error('Failed to create notification:', err);
            });
          }
        } catch (error) {
          console.error('Failed to update conversation for human agent request:', error);
        }
      }
    }

    // Check for conversation ending
    if (!sentimentAnalysis && aiResponse.includes('[CONVERSATION_ENDED]')) {
      // Only mark as ended if there are enough messages (minimum 4: 2 user + 2 bot)
      // This prevents closing on simple greetings
      if (conversationId) {
        try {
          const messageCount = await prisma.message.count({
            where: { conversationId },
          });

          // Minimum 4 messages required before allowing conversation to close
          if (messageCount < 4) {
            console.log(`Conversation ${conversationId} has only ${messageCount} messages, ignoring CONVERSATION_ENDED tag`);
            // Remove the tag but don't mark as ended
            cleanResponse = cleanResponse.replace('[CONVERSATION_ENDED]', '').trim();
          } else {
            conversationEnded = true;
            cleanResponse = cleanResponse.replace('[CONVERSATION_ENDED]', '').trim();

            // Mark conversation as RESOLVED
            const conversation = await prisma.conversation.findUnique({
              where: { id: conversationId },
            });

            if (conversation && conversation.status !== 'CLOSED' && conversation.status !== 'RESOLVED') {
              await prisma.conversation.update({
                where: { id: conversationId },
                data: { status: 'RESOLVED' },
              });

              console.log(`AI detected conversation end: ${conversationId} marked as RESOLVED (${messageCount} messages)`);

              // Trigger lead analysis in background (don't wait for it)
              const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
              fetch(`${appUrl}/api/conversations/${conversationId}/analyze-lead`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
              }).catch(err => {
                console.error('Background lead analysis failed:', err);
              });
            }
          }
        } catch (error) {
          console.error('Failed to check message count or mark conversation as resolved:', error);
          // On error, remove tag but don't mark as ended
          cleanResponse = cleanResponse.replace('[CONVERSATION_ENDED]', '').trim();
        }
      } else {
        // No conversationId, just remove the tag
        cleanResponse = cleanResponse.replace('[CONVERSATION_ENDED]', '').trim();
      }
    }

    // Check for lead capture
    if (!sentimentAnalysis && aiResponse.includes('[LEAD_CAPTURED]')) {
      leadCaptured = true;
      cleanResponse = cleanResponse.replace('[LEAD_CAPTURED]', '').trim();

      // Trigger lead analysis in background (don't wait for it)
      if (conversationId) {
        try {
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
          console.log(`Triggering lead analysis for conversation: ${conversationId}`);
          fetch(`${appUrl}/api/conversations/${conversationId}/analyze-lead`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          })
            .then(res => {
              if (!res.ok) {
                console.error(`Lead analysis failed with status: ${res.status}`);
                return res.text().then(text => {
                  console.error('Lead analysis error response:', text);
                });
              }
              return res.json();
            })
            .then(data => {
              console.log('Lead analysis completed:', data);
            })
            .catch(err => {
              console.error('Background lead analysis failed:', err);
            });
        } catch (error) {
          console.error('Failed to trigger lead analysis:', error);
        }
      }
    }

    // Parse products and orders from AI response to send as structured JSON
    // First parse products, then parse orders from the cleaned text
    let parsedProducts: { products: any[], cleanedText: string } = { products: [], cleanedText: cleanResponse };
    let parsedOrders: { orders: any[], cleanText: string } = { orders: [], cleanText: cleanResponse };

    // PRIORITY 1: Check if we have direct products from Shopify (converted to widget format)
    if (directProductsFromAI && directProductsFromAI.length > 0) {
      console.log('[Backend Parse] ✅ Using direct products from Shopify/AI (JSON format):', directProductsFromAI.length);
      console.log('[Backend Parse] First product:', JSON.stringify(directProductsFromAI[0]));
      parsedProducts = { products: directProductsFromAI, cleanedText: cleanResponse };
    }

    // PRIORITY 2: Check if we have direct orders from WooCommerce (converted to JSON format)
    if (directOrdersFromWooCommerce.length > 0 || directOrdersFromShopify.length > 0) {
      const allOrders = [...directOrdersFromWooCommerce, ...directOrdersFromShopify];
      console.log('[Backend Parse] ✅ Using direct orders (WooCommerce:', directOrdersFromWooCommerce.length, 'Shopify:', directOrdersFromShopify.length, ')');
      parsedOrders = { orders: allOrders, cleanText: cleanResponse };

      if (parsedOrders.orders.length > 0) {
        console.log('[Backend Parse] Order data:', JSON.stringify(parsedOrders.orders[0]));
        console.log('[Backend Parse] Order number:', parsedOrders.orders[0].number);
        console.log('[Backend Parse] Order items count:', parsedOrders.orders[0].items?.length || 0);
        if (parsedOrders.orders[0].items && parsedOrders.orders[0].items.length > 0) {
          console.log('[Backend Parse] First item:', JSON.stringify(parsedOrders.orders[0].items[0]));
        }
      }
    }

    // PRIORITY 3: If no direct products/orders, try parsing from AI response
    if (parsedProducts.products.length === 0 && parsedOrders.orders.length === 0) {
      try {
        console.log('[Backend Parse] Starting to parse products/orders from AI response, length:', cleanResponse?.length || 0);
        parsedProducts = parseProductsFromResponse(cleanResponse);
        console.log('[Backend Parse] Parsed products from AI:', parsedProducts.products.length);
        // Parse orders from cleanResponse (original AI response, not cleaned)
        // This ensures ORDERSTART format is still available for parsing
        parsedOrders = parseOrdersFromResponse(cleanResponse);
        console.log('[Backend Parse] Parsed orders from AI:', parsedOrders.orders.length);
        if (parsedOrders.orders.length > 0) {
          console.log('[Backend Parse] Order data:', JSON.stringify(parsedOrders.orders[0]));
          console.log('[Backend Parse] Order number:', parsedOrders.orders[0].number);
          console.log('[Backend Parse] Order items count:', parsedOrders.orders[0].items?.length || 0);
        } else {
          console.log('[Backend Parse] ❌ No orders parsed from response');
          console.log('[Backend Parse] Response preview:', cleanResponse.substring(0, 500));
        }
        console.log('[Backend Parse] Products data:', JSON.stringify(parsedProducts.products.slice(0, 2))); // Log first 2 products
      } catch (parseError: any) {
        console.error('[Backend Parse] Error parsing products/orders from response:', parseError);
        console.error('[Backend Parse] Error stack:', parseError?.stack);
        // Continue with empty arrays if parsing fails
      }
    }

    // Ensure we always have a response text (use original if cleanText is empty)
    const finalResponseText = cleanResponse || "Sorry, I cannot respond.";
    const finalCleanText = (parsedOrders.cleanText && parsedOrders.cleanText.trim()) || finalResponseText;

    console.log('[Backend Response] ========== RESPONSE DEBUG ==========');
    console.log('[Backend Response] finalResponseText length:', finalResponseText.length);
    console.log('[Backend Response] finalCleanText length:', finalCleanText.length);
    console.log('[Backend Response] products count:', parsedProducts.products?.length || 0);
    console.log('[Backend Response] orders count:', parsedOrders.orders?.length || 0);
    if (parsedOrders.orders && parsedOrders.orders.length > 0) {
      console.log('[Backend Response] Sending order:', JSON.stringify(parsedOrders.orders[0]));
    }
    console.log('[Backend Response] ========== RESPONSE DEBUG END ==========');

    const response = NextResponse.json({
      response: finalResponseText,
      conversationEnded,
      humanAgentRequested,
      leadCaptured,
      products: parsedProducts.products || [],
      orders: parsedOrders.orders || [],
      cleanText: finalCleanText // Text without product/order blocks
    });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error: any) {
    console.error("AI chat error:", error);
    const response = NextResponse.json(
      { error: "AI response could not be retrieved: " + error.message },
      { status: 500 }
    );
    try {
      const body = await request.json().catch(() => ({}));
      const chatbotId = body.chatbotId;
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    } catch { }
    return handleCors(response);
  }
}

