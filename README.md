# ICS — Instant Chat Support

AI-powered, embeddable customer support chatbot platform. Train a bot on your own content, drop one script tag on your site, and take over from a shared inbox when a customer needs a person.

Built with Next.js 16, Prisma (MongoDB), and Razorpay billing (INR).

**Live site:** https://instantchatsupport.vercel.app

## Features

- Multi-provider AI chat (Groq, OpenAI, OpenRouter, Gemini)
- Embeddable website widget and a downloadable WordPress plugin
- Knowledge base with embeddings for semantic search (PDF, URL and text sources)
- Shared inbox, tickets and lead capture
- Optional WooCommerce integration
- Multi-tenant roles (super admin / admin), plans, trials and GST invoices via Razorpay

See [md-files/FEATURES.md](md-files/FEATURES.md) for the full list.

## Quick start

Prerequisites: Node.js 18+, a MongoDB database (Atlas works), an SMTP account for verification emails.

```bash
npm install
cp .env.example .env
# edit .env: DATABASE_URL, JWT_SECRET, SMTP_*, CHAT_API_KEY
npm run db:push
npm run seed:super-admin -- you@example.com your-password "Your Name"
npm run dev
```

Then open http://localhost:3000. For production: `npm run build && npm start`.

Useful scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `db:push`, `db:generate`, `seed:super-admin`.

## Email verification

Sign-up requires email verification, so SMTP must work. In development without SMTP the verification link is printed to the server console. Before going live:

- Use a provider with SPF/DKIM set up for your sending domain (SES, Brevo, Postmark, etc.); a bare Gmail SMTP account is fine for testing only.
- Set `EMAIL_FROM` to an address on that domain.
- Send a test sign-up to a Gmail and an Outlook address and check Inbox vs Spam.

## Documentation

Setup, deployment and API-key guides live in [md-files/](md-files/).

## Contributing

Contributions are welcome. Open a PR with a clear description of the change and any migration steps.

## License

[MIT](LICENSE)
