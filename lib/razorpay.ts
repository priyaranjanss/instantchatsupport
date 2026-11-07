import Razorpay from "razorpay";

let instance: Razorpay | null = null;
let instanceKey = "";

export function getRazorpay(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables."
    );
  }

  const key = `${keyId}:${keySecret}`;
  if (instance && instanceKey === key) return instance;

  instance = new Razorpay({ key_id: keyId, key_secret: keySecret });
  instanceKey = key;
  return instance;
}

export function getRazorpayKeyId(): string {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    throw new Error(
      "NEXT_PUBLIC_RAZORPAY_KEY_ID is not configured."
    );
  }
  return keyId;
}
