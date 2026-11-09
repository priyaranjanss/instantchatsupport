# Admin Setup

ICS has two roles:

- **SUPER_ADMIN** - platform operator. Lands on `/super-admin`. Has no subscription.
- **ADMIN** - a customer who signs up at `/register`, verifies their email and manages their own chatbots at `/dashboard`.

## Create a super admin

There is no public super-admin sign-up and no default credentials. Run the seeder (safe to run repeatedly, once per account):

```bash
npm run seed:super-admin -- you@example.com your-strong-password "Your Name"
```

It loads `.env`, prints the target database name (it must match the app's `DATABASE_URL`), and removes any leftover super-admin subscription rows. Run `npm run db:push` first so the schema exists.

## Log in

1. Open `http://localhost:3000/login`.
2. Sign in with the account you seeded. Super admins are redirected to `/super-admin`; regular admins to `/dashboard`.

## Super-admin pages

- `/super-admin` - platform statistics
- `/super-admin/admins` - customer accounts and subscriptions
- `/super-admin/owners` - super-admin accounts
- `/super-admin/settings` - site settings, content, plans, trial settings
- `/super-admin/notifications` - notification templates and broadcasts
- `/super-admin/tickets` - support tickets from customers

Old `/admin/*` URLs redirect to `/super-admin/*`.

## Security notes

- Use a strong, unique password; the seeder takes it from the command line, so clear your shell history if needed.
- Keep `JWT_SECRET` secret and random.

## Troubleshooting

- **Seeder cannot connect:** check `DATABASE_URL` in `.env` and that your IP is allowed in Atlas.
- **Cannot access `/super-admin`:** the user's `role` must be `SUPER_ADMIN`; re-run the seeder with that email.
- **Prisma errors:** run `npm run db:generate`.
