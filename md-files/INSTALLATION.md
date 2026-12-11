# ICS - Installation Guide

This guide provides step-by-step instructions to run the ICS SaaS customer support chatbot platform in your local environment.

## Requirements

- Node.js 18 or higher
- MongoDB database (Atlas or local)
- npm or yarn package manager
- An API key for a chat provider (Groq, OpenAI or OpenRouter)
- An SMTP account (sign-up requires email verification)
- Razorpay account (optional, for payment features)

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Edit the `.env` file:

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority"
JWT_SECRET="your-secret-key-minimum-32-characters-long"
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_USER="you@example.com"
SMTP_PASS="your-smtp-password"
EMAIL_FROM="ICS <noreply@example.com>"
CHAT_PROVIDER="groq"
CHAT_API_KEY="your-chat-api-key"
CHAT_MODEL="openai/gpt-oss-120b"
EMBEDDING_PROVIDER="groq"
EMBEDDING_MODEL="nomic-embed-text-v1_5"
RAZORPAY_KEY_ID="rzp_test_your-key-id"
RAZORPAY_KEY_SECRET="your-razorpay-key-secret"
RAZORPAY_WEBHOOK_SECRET="your-webhook-secret"
CRON_SECRET="your-random-cron-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Environment Variables Description:

- **DATABASE_URL**: MongoDB connection URL
- **JWT_SECRET**: Secret key for JWT token encryption (minimum 32 characters)
- **SMTP_* / EMAIL_FROM**: Outbound mail for verification and password reset (without SMTP the verification link is printed to the dev console)
- **CHAT_PROVIDER / CHAT_API_KEY / CHAT_MODEL** and **EMBEDDING_***: AI configuration, see [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md)
- **RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET**: Razorpay API keys (https://dashboard.razorpay.com/app/keys)
- **RAZORPAY_WEBHOOK_SECRET**: Secret for `/api/razorpay/webhook`
- **CRON_SECRET**: Shared secret for cron job endpoints
- **NEXT_PUBLIC_APP_URL**: Your application URL

Security / billing options (see `.env.example` for defaults):

- **TRUST_PROXY_HEADERS**: Set `true` only behind a trusted proxy that sets `cf-connecting-ip` / `X-Real-IP`. Otherwise these headers are ignored (spoofable).
- **TRUSTED_PROXY_DEPTH**: Number of proxy hops in front of the app (e.g. 1 for a single nginx on the same host). `X-Forwarded-For` is ignored when `0`.
- **IP_FALLBACK_SALT**: Random string used to salt the rate-limit bucket key when no client IP header is available. Never used for authentication.
- **UPLOAD_DIR**: Private upload storage directory (default `./storage/uploads`). Files are served only through `/api/uploads/...` with a signature or an owning session — never statically. Run `node scripts/migrate-uploads.js` once after upgrading to move existing `public/uploads` files.
- **UPLOAD_SIGNING_SECRET**: HMAC key for signed upload URLs (falls back to `JWT_SECRET` if unset; prefer a dedicated secret).
- **UPLOAD_URL_TTL_SECONDS**: Lifetime of signed upload URLs (default 3600).
- **COMPANY_NAME / COMPANY_GSTIN / COMPANY_GST_STATE / COMPANY_ADDRESS**: Printed on GST invoices. `COMPANY_GST_STATE` is the 2-digit state code; inferred from `COMPANY_GSTIN` when omitted.
- **RAZORPAY_WEBHOOK_SECRET**: Shared secret configured on the Razorpay webhook for `/api/razorpay/webhook`.

For detailed instructions on obtaining API keys, see [API-KEYS-GUIDE.md](./API-KEYS-GUIDE.md).

## Step 3: Create MongoDB Database

Create a MongoDB database (local or Atlas) and set `DATABASE_URL` to point at it. No SQL `CREATE DATABASE` step is required for MongoDB Atlas — create the cluster and copy the connection string.

## Step 4: Generate Database Schema

Create database collections using Prisma:

```bash
npm run db:generate
npm run db:push
```

This will:
- Generate Prisma Client
- Push the schema to your MongoDB database
- Create all necessary collections

## Step 5: Start the Application

### Development Mode (Recommended)

```bash
npm run dev
```

Open in browser: http://localhost:3000

Chatbots answer from the **Knowledge Base** (Training tab). An optional generic store connector is available under Integrations if needed.

### Production Mode

```bash
npm run build
npm start
```

## Step 6: Create First Super Admin

```bash
npm run seed:super-admin -- you@example.com your-strong-password "Your Name"
```

Then log in at http://localhost:3000/login; super admins are redirected to `/super-admin`. Regular customers sign up at `/register` (email verification required). See [ADMIN_SETUP.md](./ADMIN_SETUP.md).

## Razorpay Webhook Setup (Optional)

In the Razorpay dashboard add a webhook pointing to `https://<your-domain>/api/razorpay/webhook` (use a tunnel such as ngrok locally) and set the same secret as `RAZORPAY_WEBHOOK_SECRET` in `.env`.

## Test Chatbot Creation

1. Go to http://localhost:3000/login and log in
2. Navigate to Dashboard
3. Click "New Chatbot" button
4. Customize your chatbot settings
5. Add knowledge base entries under the **Training** tab
6. Get the widget code and add it to a test HTML file

Test HTML file example:

```html
<!DOCTYPE html>
<html>
<head>
    <title>ICS Test</title>
</head>
<body>
    <h1>ICS Chatbot Test</h1>
    
    <!-- ICS Widget -->
    <script>
      (function () {
        var script = document.createElement('script');
        script.src = 'http://localhost:3000/widget.js';
        script.setAttribute('data-chatbot-id', 'YOUR-CHATBOT-ID');
        document.body.appendChild(script);
      })();
    </script>
</body>
</html>
```

## Transactions / Replica Set

Prisma's `$transaction` on MongoDB requires a **replica set** (any Atlas tier, including the free M0, or a self-hosted `mongod --replSet`). A plain standalone `mongod` still runs the app, with these differences:

- On boot the server logs a warning: `MongoDB transactions unavailable`.
- **Payments**: `applyVerifiedPayment` automatically falls back to sequential atomic writes (status latch + unique payment id + upsert), so checkout still completes.
- **Account deletion**: runs its delete sequence without atomicity — if it fails halfway, retry the deletion.

Recommended: use an Atlas replica-set connection string (`mongodb+srv://...`).

## Scheduled Jobs (Cron)

`/api/cron/check-trial-expiry` expires trials, cancels finished subscriptions, and emails plan-expiry reminders (controlled by the super-admin `trialReminderDays` / reminder settings; idempotent per billing period). Secure it with `CRON_SECRET` and run it daily:

```cron
# crontab -e (self-hosted VPS)
0 6 * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://your-domain.com/api/cron/check-trial-expiry
0 3 * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://your-domain.com/api/cron/refresh-knowledge
```

`/api/cron/refresh-knowledge` re-reads every knowledge source that was added from a web page (about once a day each) and rebuilds its passages when the page changed. On Vercel it is already scheduled in `vercel.json`; Vercel sends `CRON_SECRET` as the bearer token when that variable is set.

On Vercel both daily jobs are in `vercel.json`. Invoices for a payment are generated automatically when the payment is verified — no cron needed.

### Missed-chat alerts (every minute)

`/api/cron/missed-chats` rings the owner's phone again, about once a minute, for every chat that is waiting for a person and that nobody has picked up (up to 10 rings, for at most 6 hours). The first ring happens at handoff; this job sends the repeats and the "missed chat" bell entry.

It must run **every minute**. Vercel's Hobby plan does not allow a 1-minute cron (a deploy with one fails), so it is not in `vercel.json`. Use an external pinger instead, for example [cron-job.org](https://cron-job.org) (free):

- URL: `https://your-domain.com/api/cron/missed-chats`
- Schedule: every minute
- Request header: `Authorization: Bearer <your CRON_SECRET>`

On a VPS:

```cron
* * * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://your-domain.com/api/cron/missed-chats
```

Calling it more often is harmless. On Vercel Pro you can add `{ "path": "/api/cron/missed-chats", "schedule": "* * * * *" }` to `vercel.json` instead.

### Phone alerts (web push)

Generate keys once with `npm run push:keys` and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`. Owners then turn alerts on from the inbox ("Ring this device when a chat waits") and can install the inbox as a phone app. On iPhone, alerts need the app installed from Safari (Share, then Add to Home Screen; iOS 16.4 or later).

## Payment Data Retention

Indian tax records must be retained (~8 years). When an account is deleted, its **Payment rows survive anonymized** (`userId` cleared); Razorpay order/payment IDs, amounts, plan, and period are kept. GST invoices likewise persist with the billing snapshot taken at issue time. Subscriptions, sessions, chats, and all other user data are deleted.

## Troubleshooting

### Database Connection Error
- Ensure MongoDB is reachable
- Verify DATABASE_URL is a valid MongoDB connection string
- Check database credentials

### AI Provider Error
- Verify CHAT_API_KEY matches CHAT_PROVIDER
- Check that CHAT_MODEL is a valid model id for that provider
- Check the provider account has credits / quota

### Widget Not Loading
- Check browser console for errors
- Verify CORS settings
- Ensure Chatbot ID is correct
- Check that the widget.js file is accessible

### Prisma Errors
- Run `npm run db:generate` again
- Check DATABASE_URL format (must be MongoDB)
- Ensure database is accessible
- Try `npx prisma db push --force-reset` ( This will delete all data!)

### Port Already in Use
- Change the port in `package.json` scripts
- Or kill the process using port 3000:
  - Windows: `netstat -ano | findstr:3000` then `taskkill /PID <pid> /F`
  - Mac/Linux: `lsof -ti:3000 | xargs kill`

## Features

 **Core Features:**
- User registration and login
- Multiple chatbot management
- Knowledge-base powered AI responses
- Customizable widget
- Conversation history

 **Advanced Features:**
- Admin panel (`/super-admin`)
- Analytics and reporting
- Razorpay payment integration
- Multi-tenant SaaS structure

## Next Steps

After installation:
1. Read [FEATURES.md](./FEATURES.md) to learn about all features
2. Check [API-KEYS-GUIDE.md](./API-KEYS-GUIDE.md) for API setup
3. Review [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment
4. See [KNOWLEDGE_BASE.md](./KNOWLEDGE_BASE.md) to train your chatbot

## Support

If you encounter issues or have questions:
- Check the troubleshooting section above
- Review other documentation files
- Check GitHub Issues (if available)
- Contact support (if available)

## License

MIT - see [LICENSE](../LICENSE).
