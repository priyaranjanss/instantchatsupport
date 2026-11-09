# ICS - Deployment Guide

ICS is a Next.js 16 app (`output: 'standalone'`) backed by MongoDB. It runs on Vercel or any Node host. There is no separate WebSocket server.

## 1. Prerequisites

- A MongoDB **replica set** (Atlas, any tier including free M0). See "Transactions" in [INSTALLATION.md](./INSTALLATION.md).
- An SMTP provider for verification and password-reset emails.
- A Groq, OpenAI or OpenRouter API key for chat (see [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md)).
- Optional: a Razorpay account for paid plans.

## 2. Environment variables

Set every variable from [.env.example](../.env.example) in your host. The important ones in production:

```
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-domain.com
DATABASE_URL=mongodb+srv://...
JWT_SECRET=<long random string>
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM="ICS <noreply@your-domain.com>"
CRON_SECRET=<random string>
CHAT_PROVIDER, CHAT_API_KEY, CHAT_MODEL
EMBEDDING_PROVIDER, EMBEDDING_API_KEY, EMBEDDING_MODEL
RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID, RAZORPAY_WEBHOOK_SECRET
UPLOAD_DIR, UPLOAD_SIGNING_SECRET
TRUST_PROXY_HEADERS, TRUSTED_PROXY_DEPTH   (only if behind a proxy you control)
```

## 3. Deploy

### Vercel

1. Import the GitHub repo at https://vercel.com.
2. Add the environment variables above.
3. Deploy. The build command is `npm run build` (`prisma generate && next build`).
4. From your machine, once: `npm run db:push` against the production `DATABASE_URL`.

Uploads are written to `UPLOAD_DIR` on local disk. Serverless hosts have no persistent disk, so use a Node host with a volume if you rely on uploads.

### Self-hosted Node

```bash
npm run build:standalone   # or: npm run package, to produce ics-standalone.tar.gz
npm run start:standalone   # runs .next/standalone/server.js
```

Put nginx or Caddy in front for TLS.

## 4. First super admin

```bash
npm run seed:super-admin -- you@example.com a-strong-password "Your Name"
```

See [ADMIN_SETUP.md](./ADMIN_SETUP.md).

## 5. Razorpay webhook

1. Razorpay Dashboard > Accounts & Settings > Webhooks > Add New Webhook.
2. URL: `https://your-domain.com/api/razorpay/webhook`.
3. Choose a strong secret and select `payment.authorized`, `payment.captured`, `order.paid`.
4. Set the same secret as `RAZORPAY_WEBHOOK_SECRET`.
5. Run `npm run db:push` once so the unique index on `payments.razorpayPaymentId` exists.

Use `rzp_test_...` keys until you are ready, then switch all three key variables to `rzp_live_...`.

## 6. Cron

Call `/api/cron/check-trial-expiry` daily with `Authorization: Bearer $CRON_SECRET`. Details in [INSTALLATION.md](./INSTALLATION.md). On Vercel, add a `vercel.json` cron entry (the repo does not ship one).

## 7. Email deliverability

Verification emails gate sign-up. Use a sender domain with SPF and DKIM, set `EMAIL_FROM` to that domain, and test sign-up with Gmail and Outlook addresses (check Spam too).

## 8. Embedding the widget

Each chatbot's Integrations page shows the snippet:

```html
<script>
  (function () {
    var script = document.createElement('script');
    script.src = 'https://your-domain.com/widget.js';
    script.setAttribute('data-chatbot-id', 'YOUR-CHATBOT-ID');
    document.body.appendChild(script);
  })();
</script>
```

Set the chatbot's website field to restrict which origins may use it (see `lib/widget-origin.ts`).

## 9. Pre-launch checklist

- [ ] All environment variables set; secrets are random
- [ ] `npm run db:push` run against production
- [ ] Super admin created
- [ ] Razorpay webhook configured and tested
- [ ] SMTP verified; sign-up email lands in Gmail and Outlook inboxes
- [ ] Cron job scheduled
- [ ] Contact details set in `lib/site-contact.ts` and super-admin settings
- [ ] Domain and TLS active

## Troubleshooting

- **Build error:** run `npx prisma generate`, then `npm run typecheck`.
- **Database connection:** allow your host's IP in Atlas network access; check the connection string.
- **Widget not loading / CORS:** confirm `script.src` uses your public URL and the chatbot's website restriction matches the embedding site.
