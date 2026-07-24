# SaaS platform notes

## Super Admin

Create via seeder (can run multiple times for multiple accounts). Platform operators — no subscription/plan:

```bash
npm run seed:super-admin -- you@example.com your-password "Your Name"
```

Re-running the seeder also removes any leftover Super Admin subscription rows.
Login verifies DB credentials → reads `role` → `SUPER_ADMIN` → `/super-admin`, `ADMIN` → `/dashboard`.

No env credentials and no public super-admin signup.

## Demo

Public demo is **admin dashboard only** (`admin@demo.com` / `admin123`).

## WooCommerce integration

WooCommerce is connected **per chatbot** by each Admin (store URL + credentials in chatbot settings).
