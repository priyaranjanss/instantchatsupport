# ICS - Installation Guide

This guide provides step-by-step instructions to run the ICS SaaS customer support chatbot platform in your local environment.

## Requirements

- Node.js 18 or higher
- MongoDB database (Atlas or local)
- npm or yarn package manager
- OpenAI API key (for AI features)
- Stripe account (optional, for payment features)

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp.env.example.env
```

Edit the `.env` file:

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority"
JWT_SECRET="your-secret-key-minimum-32-characters-long"
OPENAI_API_KEY="sk-your-openai-api-key"
STRIPE_SECRET_KEY="sk_test_your-stripe-secret-key"
STRIPE_WEBHOOK_SECRET="whsec_your-webhook-secret"
CRON_SECRET="your-random-cron-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Environment Variables Description:

- **DATABASE_URL**: MongoDB connection URL
- **JWT_SECRET**: Secret key for JWT token encryption (minimum 32 characters)
- **OPENAI_API_KEY**: OpenAI API key (get from https://platform.openai.com/api-keys)
- **STRIPE_SECRET_KEY**: Stripe secret key (get from https://dashboard.stripe.com/apikeys)
- **STRIPE_WEBHOOK_SECRET**: Stripe webhook secret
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

## Step 6: Create First Admin Account

### Method 1: Using Script (Recommended)

Run the admin creation script:

```bash
npm run create-admin
```

This creates a super-admin user with default credentials:
- **Email:** admin@example.com
- **Password:** admin123
- **Name:** Admin User

### Custom Admin Credentials

```bash
npm run create-admin <email> <password> <name>
```

**Example:**
```bash
npm run create-admin admin@ICS.com MySecurePassword123 "Admin User"
```

### Method 2: Manual Database Update

If you already have a user account, you can promote them to super-admin in MongoDB (role field = `SUPER_ADMIN`).

After creating the admin account:
1. Log in at http://localhost:3000/login
2. You'll be redirected to `/super-admin` if you're a super-admin
3. **Important:** Change your password after first login!

For more details, see [ADMIN_SETUP.md](./ADMIN_SETUP.md).

## Stripe Webhook Setup (Optional)

To test Stripe webhooks locally:

1. Install Stripe CLI: https://stripe.com/docs/stripe-cli
2. Login: `stripe login`
3. Start webhook forwarding:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

4. Copy the webhook secret and add it to your `.env` file as `STRIPE_WEBHOOK_SECRET`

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
      (function {
        var script = document.createElement('script');
        script.src = 'http://localhost:3000/widget.js';
        script.setAttribute('data-chatbot-id', 'YOUR-CHATBOT-ID');
        document.body.appendChild(script);
      });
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
```

On Vercel, add a `vercel.json` cron entry hitting the same URL. Invoices for a payment are generated automatically when the payment is verified — no cron needed.

## Payment Data Retention

Indian tax records must be retained (~8 years). When an account is deleted, its **Payment rows survive anonymized** (`userId` cleared); Razorpay order/payment IDs, amounts, plan, and period are kept. GST invoices likewise persist with the billing snapshot taken at issue time. Subscriptions, sessions, chats, and all other user data are deleted.

## Troubleshooting

### Database Connection Error
- Ensure MongoDB is reachable
- Verify DATABASE_URL is a valid MongoDB connection string
- Check database credentials

### OpenAI API Error
- Verify OPENAI_API_KEY is correct
- Check that you have API credits
- Ensure billing is set up on your OpenAI account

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
- Stripe payment integration
- Multi-tenant SaaS structure

## Next Steps

After installation:
1. Read [FEATURES.md](./FEATURES.md) to learn about all features
2. Check [API-KEYS-GUIDE.md](./API-KEYS-GUIDE.md) for API setup
3. Review [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment
4. See [TRAINING_GUIDE.md](./TRAINING_GUIDE.md) to train your chatbot

## Support

If you encounter issues or have questions:
- Check the troubleshooting section above
- Review other documentation files
- Check GitHub Issues (if available)
- Contact support (if available)

## License

This project is for educational purposes.
