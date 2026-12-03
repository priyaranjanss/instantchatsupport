import { sealSecret } from "./secret-box";
import { normalizeStoreUrl } from "./woocommerce";

/**
 * Maps the dashboard's store settings onto chatbot columns.
 * The API secret is encrypted before it is saved and is never sent back.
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

/** Returns an error message when the store settings cannot work, otherwise null. */
export function validateStoreConnector(data: Record<string, unknown>): string | null {
  const enabled = data.storeConnectorEnabled !== undefined
    ? !!data.storeConnectorEnabled
    : data.woocommerceEnabled !== undefined
      ? !!data.woocommerceEnabled
      : undefined;
  const incoming = data.storeBaseUrl !== undefined ? data.storeBaseUrl : data.woocommerceDomain;
  if (incoming !== undefined && incoming !== null && String(incoming).trim() && !normalizeStoreUrl(String(incoming))) {
    return "Store URL must be a valid https:// address.";
  }
  if (enabled && !normalizeStoreUrl(String(incoming ?? ""))) {
    return "Turn the store on only with a valid https:// address.";
  }
  return null;
}

/** Map generic API/body fields onto Prisma update data. */
export function storeConnectorToPrisma(data: Record<string, unknown>) {
  const enabled = data.storeConnectorEnabled !== undefined
    ? !!data.storeConnectorEnabled
    : data.woocommerceEnabled !== undefined
      ? !!data.woocommerceEnabled
      : undefined;

  return {
    woocommerceEnabled: enabled,
    woocommerceDomain: (() => {
      const incoming = data.storeBaseUrl !== undefined ? data.storeBaseUrl : data.woocommerceDomain;
      if (incoming === undefined) return undefined;
      if (incoming === null || !String(incoming).trim()) return null;
      return normalizeStoreUrl(String(incoming));
    })(),
    woocommerceUsername: data.storeApiUsername !== undefined
      ? String(data.storeApiUsername || "") || null
      : data.woocommerceUsername !== undefined
        ? String(data.woocommerceUsername || "") || null
        : undefined,
    woocommerceAppPassword: (() => {
      const incoming = data.storeApiPassword !== undefined ? data.storeApiPassword : data.woocommerceAppPassword;
      if (incoming === undefined) return undefined;
      const value = String(incoming ?? "").trim();
      if (!value || value === "********") return undefined;
      return sealSecret(value);
    })(),
  };
}
