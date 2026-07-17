# ChatFlow

AI-powered, embeddable customer support chatbot platform with multi-model AI support, e-commerce integrations (WooCommerce & Shopify), and an admin dashboard for managing bots, conversations, and subscriptions.

## Key Features

- Multi-model AI support (OpenAI, Gemini, OpenRouter)
- Embeddable widget for websites
- Knowledge-base with embeddings for semantic search
- E-commerce integrations (WooCommerce, Shopify)
- Role-based access and multi-tenant support
- Admin dashboard, billing (Stripe, PayPal), and ticketing

## Quick Start

Prerequisites:
- Node.js 18+ and npm or pnpm
- A database (Postgres recommended) and a configured `DATABASE_URL`

Install and run locally:

```bash
npm install
cp .env.example .env
# edit .env to set DATABASE_URL and API keys
npm run dev
```

Build for production:

```bash
npm run build
npm start
```

Database:
- Prisma is used for schema and migrations. Run `npx prisma migrate deploy` or `npm run db:push` as appropriate for your environment.

Useful scripts (see `package.json`):
- `dev` — Run Next.js dev server
- `build` — Build the app
- `start` — Start the production server
- `create-admin` — Create an admin user (one-time utility)

## Contributing

Contributions are welcome. Open a PR with a clear description of changes and any migration steps.

## Notes

This README is a concise starter guide. See the repository docs for deeper setup and deployment notes.
