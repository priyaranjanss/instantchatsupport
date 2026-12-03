# WooCommerce order lookup — QA

Use a store you control. Do not point this at a shop whose orders you are not allowed to read. The app database for this test is `ics_dev`, not production.

## What the check is

The chatbot can read orders and products. It cannot create or change them.

An order is shown only when the visitor gives:

- the order number **or** the checkout email, and
- the last 4 digits of the phone number on the order **or** the delivery PIN

A wrong guess gets one sentence: "Those details did not match an order." The reply does not say which part was wrong, and it does not include the order's status, total, email, phone, or PIN.

Five wrong checks in the same conversation pause lookups for 30 minutes.

A customer who is logged in on the WordPress site can skip the questions. The ICS plugin signs a 10-minute token with the WooCommerce consumer secret. The widget sends it as `wooVisitorToken`.

Prices in INR are shown in rupees (₹). No delivery date is invented.

## Connect a store

1. In WooCommerce, create a REST API key with **Read** permission. Copy the consumer key and consumer secret.
2. In ICS, open the chatbot → Install & integrations → Store connection.
3. Turn it on. Store URL must be `https://…`. API username is the consumer key. API key is the consumer secret.
4. Save, then Test connection. It should say the store is connected and name the currency. It does not print an order.

## Try it in the widget

- "Where is my order?" → the bot asks for the order number or checkout email, and the last 4 digits or the delivery PIN. No order card.
- Order number + a wrong PIN, five times → the fifth reply says lookup is paused. A correct PIN in that same conversation still does not show the order.
- Order number + the real last 4, in a new conversation → one order card, total in ₹, no email or phone on the card.
- Checkout email + delivery PIN → the same, for orders on that email only.

## Logged-in customers

1. On the WordPress site, open Settings → ICS and paste the same consumer secret. Leave the field blank later to keep the saved secret.
2. Log in as a customer who has a billing email.
3. Open the widget. Asking "where is my order?" shows that customer's orders without a PIN.

The token is `base64url(json).base64url(hmac)`. The JSON keys are `chatbotId`, `email`, `exp` (unix seconds). It is signed with HMAC-SHA256 of the consumer secret, and it is refused after 15 minutes or for a different chatbot.
