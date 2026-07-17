/**
 * Optional store cart / order helpers.
 * Disabled by default; knowledge base is the primary source.
 */

export async function getStoreProducts(
  _message: string,
  _storeUrl?: string | null,
  _token?: string | null,
  _history?: any,
  _enabled?: boolean
): Promise<{ context: string; products: any[] }> {
  return { context: "", products: [] };
}

export function formatStoreProductsForWidget(_products: any[]): any[] {
  return [];
}

export async function getStoreCustomerOrders(
  _storeUrl: string,
  _adminToken: string,
  _email?: string,
  _orderNumber?: string,
  _limit?: number
): Promise<{ orders: any[]; error?: string }> {
  return { orders: [], error: "Store order lookup is not configured" };
}

export function formatStoreOrdersForWidget(_orders: any[]): any[] {
  return [];
}

export async function createOrUpdateStoreCart(): Promise<any> {
  throw new Error("Store cart is not available");
}

export async function getStoreCart(): Promise<any> {
  throw new Error("Store cart is not available");
}

export async function removeFromStoreCart(): Promise<any> {
  throw new Error("Store cart is not available");
}

export async function updateStoreCartQuantity(): Promise<any> {
  throw new Error("Store cart is not available");
}

export function formatStoreCartForWidget(_cart: any): any {
  return null;
}

/** Compatibility aliases for existing call sites */
export const getChatbotShopifyProducts = getStoreProducts;
export const convertShopifyProductsToWidgetFormat = formatStoreProductsForWidget;
export const getShopifyCustomerOrders = getStoreCustomerOrders;
export const formatShopifyOrdersForWidget = formatStoreOrdersForWidget;
export const createOrUpdateShopifyCart = createOrUpdateStoreCart;
export const getShopifyCart = getStoreCart;
export const removeFromShopifyCart = removeFromStoreCart;
export const updateShopifyCartQuantity = updateStoreCartQuantity;
export const formatShopifyCartForWidget = formatStoreCartForWidget;
