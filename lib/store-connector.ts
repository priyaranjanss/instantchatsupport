import { sealSecret } from "@/lib/secret-box";
import { normalizeStoreUrl } from "@/lib/woocommerce";

/**
 * Maps the dashboard's "My store runs on WooCommerce" settings to chatbot columns.
 * The API password is encrypted before it is saved and is never sent back.
 */

export type StoreConnectorConfig = {
  storeConnectorEnabled: boolean;
  storeBaseUrl: string | null;
  storeApiUsername: string | null;
  storeApiPassword: string | null;
};

export function toStoreConnector(chatbot: {
  woocommerceEnabled?: boolean | null;
  woocommerceDomain?: string | null;
  woocommerceUsername?: string | null;
  woocommerceAppPassword?: string | null;
}): StoreConnectorConfig & { storeApiPasswordSet: boolean } {
  return {
    storeConnectorEnabled: !!chatbot.woocommerceEnabled,
    storeBaseUrl: chatbot.woocommerceDomain || null,
    storeApiUsername: chatbot.woocommerceUsername || null,
    storeApiPassword: "",
    storeApiPasswordSet: !!chatbot.woocommerceAppPassword,
  };
}

/** Map generic API/body fields onto Prisma update data */
export function storeConnectorToPrisma(data: Record<string, any>) {
  const enabled =
    data.storeConnectorEnabled !== undefined
      ? !!data.storeConnectorEnabled
      : data.woocommerceEnabled !== undefined
        ? !!data.woocommerceEnabled
        : undefined;

  return {
    woocommerceEnabled: enabled,
    woocommerceDomain: (() => {
      const incoming = data.storeBaseUrl !== undefined ? data.storeBaseUrl : data.woocommerceDomain;
      if (incoming === undefined) return undefined;
      return normalizeStoreUrl(incoming) ?? null;
    })(),
    woocommerceUsername:
      data.storeApiUsername !== undefined
        ? data.storeApiUsername || null
        : data.woocommerceUsername !== undefined
          ? data.woocommerceUsername || null
          : undefined,
    woocommerceAppPassword: (() => {
      const incoming =
        data.storeApiPassword !== undefined
          ? data.storeApiPassword
          : data.woocommerceAppPassword;
      if (incoming === undefined) return undefined;
      if (!incoming || incoming === "********") return undefined;
      return sealSecret(String(incoming).trim());
    })(),

  };
}

/** Returns an error message when the store settings can't work, else null. */
export function validateStoreConnector(data: Record<string, any>): string | null {
  const url = data.storeBaseUrl !== undefined ? data.storeBaseUrl : data.woocommerceDomain;
  if (url !== undefined && url !== null && String(url).trim() && !normalizeStoreUrl(url)) {
    return "Store URL must be a valid https:// address";
  }
  return null;
}
