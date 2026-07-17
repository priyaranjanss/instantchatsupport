import checkoutNodeJssdk from '@paypal/checkout-server-sdk';

function requirePayPalCredentials() {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "PayPal credentials are not configured. Set NEXT_PUBLIC_PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET."
    );
  }

  return { clientId, clientSecret };
}

const { clientId, clientSecret } = (() => {
  try {
    return requirePayPalCredentials();
  } catch {
    // Lazy-fail on first API call if env is missing during build
    return { clientId: "", clientSecret: "" };
  }
})();

const environment = process.env.PAYPAL_MODE === 'live'
    ? new checkoutNodeJssdk.core.LiveEnvironment(clientId || "missing", clientSecret || "missing")
    : new checkoutNodeJssdk.core.SandboxEnvironment(clientId || "missing", clientSecret || "missing");

const client = new checkoutNodeJssdk.core.PayPalHttpClient(environment);

export { client, requirePayPalCredentials };
