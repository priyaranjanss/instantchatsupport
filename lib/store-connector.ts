/**
 * Optional store connector mapping.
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
    woocommerceDomain:
      data.storeBaseUrl !== undefined
        ? data.storeBaseUrl || null
        : data.woocommerceDomain !== undefined
          ? data.woocommerceDomain || null
          : undefined,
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
      return incoming;
    })(),

  };
}
