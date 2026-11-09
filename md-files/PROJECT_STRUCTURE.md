# ICS - Project Structure

```
instantchatsupport/
├── app/                        # Next.js 16 App Router
│   ├── (auth)/                 # login, register, verify-email, verification, forgot/reset-password, plans
│   ├── dashboard/              # Customer (ADMIN) area
│   │   ├── chatbots/           # Chatbot list and settings
│   │   ├── training/           # Knowledge base
│   │   ├── conversations/      # Shared inbox
│   │   ├── tickets/, chatbot-tickets/
│   │   ├── leads/, analytics/, integrations/
│   │   ├── invoices/, limits/, settings/
│   ├── super-admin/            # Platform operator area (admins, owners, settings, notifications, tickets)
│   ├── api/                    # Route handlers (see below)
│   ├── contact/, features/, how-it-works/, use-cases/, pricing/   # Marketing pages
│   ├── privacy-policy/, terms-of-service/
│   ├── submit-ticket/, my-tickets/                                # Public ticket pages
│   ├── payment/                # Checkout and payment status
│   ├── widget-preview/         # Widget preview (used inside the chatbot settings page)
│   └── page.tsx                # Landing page
├── components/                 # UI: ui/ (Radix wrappers), site/ (marketing), console/, inbox/, chat/, leads/, super-admin/, workflows/, auth/
├── hooks/                      # use-toast, use-redirect-if-authenticated
├── lib/                        # Server and shared logic (auth, rag, embeddings, ai-config, razorpay, email, rate-limit, site-contact, ...)
│   └── workflow/               # Workflow engine and actions (send-email, send-message, create-lead, call-webhook, ...)
├── prisma/schema.prisma        # MongoDB schema
├── public/                     # widget.js, demo-chat.html, favicons
├── scripts/                    # seed-super-admin.js, set-enterprise.js, migrate-uploads.js, verify-email.js
├── storage/uploads/            # Private uploads (served only via /api/uploads)
├── wordpress-plugin/           # WordPress plugin source and docs
├── middleware.ts               # Route protection
├── md-files/                   # Documentation
├── .env.example
├── LICENSE
└── README.md
```

## API routes (`app/api/`)

| Path | Purpose |
|---|---|
| `auth/*` | login, logout, register, me, verify-email, resend-verification, forgot-password, reset-password |
| `chatbots/*` | CRUD, knowledge base (list, reindex, test-search, analytics), tickets, WordPress plugin download |
| `conversations/*` | Conversations, messages, widget endpoint, heartbeat, lead analysis |
| `ai/chat` | Widget chat completion |
| `leads/*` | Leads, stats, CSV export |
| `tickets/*`, `chatbot-tickets` | Support tickets |
| `public/*` | Unauthenticated: contact form, tickets, my-tickets lookup |
| `razorpay/*`, `payment-session/*` | Checkout, payment verification, webhook |
| `invoices/*`, `subscription-plans`, `subscription-check`, `user/subscription*`, `cancel-subscription`, `limits`, `currency` | Billing and plan limits |
| `workflows/*` | Workflow automation |
| `notifications/*`, `analytics` | Notifications and analytics |
| `upload`, `uploads/[...path]`, `parse-document`, `parse-url` | File and URL ingestion |
| `site-settings`, `plugins/check`, `store/*` | Public settings, plugin check, store connector |
| `super-admin/*` | Admins, settings, stats, notification templates, tickets |
| `cron/check-trial-expiry` | Daily job (secured with `CRON_SECRET`) |
| `test-email` | Dev-only email test (disabled in production) |

## Data model (`prisma/schema.prisma`)

Organization, User (roles `SUPER_ADMIN` / `ADMIN`), Subscription, Chatbot, KnowledgeBase, Conversation, Message, Lead, Notification, NotificationTemplate, Ticket / TicketMessage, ChatbotTicket / ChatbotTicketMessage, Workflow / WorkflowExecution, SiteSettings, PaymentSession, Payment, Invoice / InvoiceCounter, RateLimitBucket, LoginAttempt.

## Key conventions

- Auth is a JWT in an HTTP cookie; `middleware.ts` and `lib/middleware.ts` enforce roles.
- AI providers are configured app-wide via env (see [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md)).
- Public contact details live in `lib/site-contact.ts`.
- There is no WebSocket server; the inbox and widget poll.

## Related docs

[INSTALLATION.md](./INSTALLATION.md), [DEPLOYMENT.md](./DEPLOYMENT.md), [ADMIN_SETUP.md](./ADMIN_SETUP.md), [API-KEYS-GUIDE.md](./API-KEYS-GUIDE.md), [KNOWLEDGE_BASE.md](./KNOWLEDGE_BASE.md), [FEATURES.md](./FEATURES.md), [ecommerce.md](./ecommerce.md).
