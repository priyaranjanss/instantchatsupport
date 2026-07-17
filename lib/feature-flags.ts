/**
 * Optional store connectors can be enabled per chatbot by admins.
 * Knowledge base remains the default answer source.
 */
export const STORE_INTEGRATIONS_ENABLED = true;

export function areStoreIntegrationsEnabled(): boolean {
  return STORE_INTEGRATIONS_ENABLED;
}
