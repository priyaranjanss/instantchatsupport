# ICS - Deployment Guide

This guide provides step-by-step instructions to deploy ICS to a production environment.

## Deploy to Vercel

Vercel is the easiest deployment option for Next.js projects.

1. Go to https://vercel.com
2. Sign in with GitHub
3. Click "Import Project"
4. Select your repository
5. Configure environment variables (see below)
6. Click "Deploy"

### Environment Variables (Vercel)

Add these variables in the Vercel dashboard:

```
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-...
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_...
```

## Database Setup

### MongoDB (Recommended)

1. Go to https://mongodb.com
2. Create a new cluster (free tier available)
3. Go to Database > Connect > Drivers
4. Copy the MongoDB connection string
5. Add it to Vercel as DATABASE_URL

Example:

```
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority"
```

### Prisma Migrations

After Vercel deployment:

```bash
# Locally
npx prisma generate
npx prisma db push
```

Or add to Vercel build script in `package.json`:

```json
"build": "prisma generate && prisma db push && next build"
```

## Socket.io Server Deployment

Socket.io requires a separate server (Vercel serverless functions don't support WebSockets).

### Deploy to Heroku

1. Go to https://heroku.com
2. Create a new app
3. Connect with GitHub

**Create Procfile:**
```
web: node server.js
```

**Config Vars (Heroku):**
```
NODE_ENV=production
PORT=3000
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority
JWT_SECRET=your-secret-key
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

### Deploy to Railway

1. Go to https://railway.app
2. "New Project" > "Deploy from GitHub repo"
3. Start command: `node server.js`
4. Add environment variables

### Deploy to Render

1. Go to https://render.com
2. "New Web Service"
3. Connect GitHub repo
4. Start command: `node server.js`
5. Add environment variables

## Razorpay Production Setup

### Webhook Endpoint

The webhook grants the plan even if the buyer closes the tab before the checkout callback runs.

1. Razorpay Dashboard > Accounts & Settings > Webhooks
2. Click "Add New Webhook"
3. URL: `https://your-app.vercel.app/api/razorpay/webhook`
4. Set a strong secret and select events:
   - `payment.authorized`
   - `payment.captured`
   - `order.paid`
5. Add the same secret as `RAZORPAY_WEBHOOK_SECRET`
6. Run `npm run db:push` once so the unique index on `payments.razorpayPaymentId` exists

### Test vs Production Keys

Development:
```
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
```

Production:
```
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_WEBHOOK_SECRET=...
```

## OpenAI API Setup

1. Go to https://platform.openai.com
2. Create API key
3. Set up billing
4. Configure usage limits
5. Add to Vercel

**Important**: To protect your API key:
- Use server-side only 
- Never use client-side 
- Add rate limiting
- Monitor usage regularly

## Security Settings

### CORS Configuration

In `next.config.js`:

```javascript
module.exports = {
  async headers {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: 'your-domain.com' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE' },
        ],
      },
    ]
  },
}
```

### Environment Variables

 **Never commit:**
- API keys
- Database passwords
- JWT secrets

 **Use:**
- Vercel environment variables
- `.env.local` (local development)
- `.env.example` (template for team)

## Monitoring and Logging

### Vercel Analytics

1. Vercel dashboard > Analytics tab
2. View performance metrics

### Error Tracking - Sentry

```bash
npm install @sentry/nextjs
```

`sentry.client.config.js`:
```javascript
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1.0,
});
```

### Logging - Better Stack (Logtail)

```bash
npm install @logtail/node
```

## Health Checks

Create API health endpoint:

`app/api/health/route.ts`:
```typescript
export async function GET {
  return Response.json({
    status: 'ok',
    timestamp: new Date.toISOString,
  });
}
```

## Performance Optimization

### Next.js Optimization

```javascript
// next.config.js
module.exports = {
  images: {
    domains: ['your-cdn.com'],
    formats: ['image/avif', 'image/webp'],
  },
  compress: true,
  poweredByHeader: false,
}
```

### Database Connection (MongoDB)

The Prisma schema already uses MongoDB:

```prisma
datasource db {
  provider = "mongodb"
  url = env("DATABASE_URL")
}
```

### Caching (Optional)

Add Redis:

```bash
npm install ioredis
```

## CI/CD Pipeline

### GitHub Actions

`.github/workflows/deploy.yml`:
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - run: npx prisma generate
```

## Domain Setup

### Custom Domain (Vercel)

1. Vercel dashboard > Settings > Domains
2. Add domain
3. Update DNS records:
   - A record: `76.76.21.21`
   - CNAME: `cname.vercel-dns.com`

### SSL Certificate

Vercel automatically provides SSL certificates (Let's Encrypt).

## Pre-deployment Checklist

- [ ] All environment variables are set
- [ ] Database migrations are run
- [ ] Razorpay webhook endpoint is configured
- [ ] OpenAI API key is tested
- [ ] CORS settings are configured
- [ ] Error tracking is set up
- [ ] Performance monitoring is active
- [ ] Backup strategy is determined
- [ ] Domain and SSL are configured
- [ ] Rate limiting is added (optional)

## Troubleshooting

### Build Error

```bash
# Prisma generate error
npx prisma generate

# TypeScript error
npm run build
```

### Database Connection

```typescript
// lib/prisma.ts - Connection pooling
import { PrismaClient } from '@prisma/client'

const prismaClientSingleton =  => {
  return new PrismaClient({
    log: ['query', 'error', 'warn'],
  })
}

const prisma = globalThis.prisma ?? prismaClientSingleton

export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma
```

### Widget CORS Error

If you get CORS errors when loading widget from different domain:

```javascript
// next.config.js
module.exports = {
  async headers {
    return [
      {
        source: '/widget.js',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    ]
  },
}
```

## Support

For deployment issues:
- Vercel Docs: https://vercel.com/docs
- Prisma Docs: https://www.prisma.io/docs
- Next.js Docs: https://nextjs.org/docs

## Post-Deployment

1. Test:
   - Is homepage loading?
   - Is login/register working?
   - Is chatbot creation working?
   - Is widget embed working?
   - Are AI responses coming?

2. Is monitoring active?
3. Are backups running regularly?
4. Is SSL certificate active?

**Congratulations! Your application is now live!**
