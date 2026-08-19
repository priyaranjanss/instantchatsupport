/**
 * Optional store catalog helpers (products / orders).
 * Knowledge base remains the primary answer source when this is not configured.
 */

export async function getChatbotProducts(
  message: string,
  domain?: string | null,
  username?: string | null,
  appPassword?: string | null,
  enabled?: boolean,
  openai?: any,
  aiModel?: string,
  gemini?: any,
  history?: any[]
): Promise<{ context: string; products: any[] }> {
  return { context: "", products: [] };
}

export async function searchOrdersByEmail(
  _domain: string,
  _username: string,
  _appPassword: string,
  _email: string
): Promise<any[]> {
  return [];
}

export async function getOrderByNumber(
  _domain: string,
  _username: string,
  _appPassword: string,
  _orderNumber: string
): Promise<any | null> {
  return null;
}

export function formatOrderForAI(_order: any): string {
  return "";
}
