# 🔐 Admin Panel Access Guide

This guide explains how to access the admin panel.

## 📋 Step 1: Create Admin User

### Method 1: Automatic Creation with Script (Recommended)

Run the following command in your terminal:

```bash
npm run create-admin
```

This command creates an admin user with the following default credentials:
- **Email:** admin@example.com
- **Password:** admin123
- **Name:** Admin User

### Create Admin with Custom Credentials

```bash
npm run create-admin <email> <password> <name>
```

**Example:**
```bash
npm run create-admin admin@chatflow.com MySecurePassword123 "Admin User"
```

### Method 2: Make Existing User Admin

If you already have a user account and want to make them admin:

```bash
npm run create-admin your-email@example.com your-password "Your Name"
```

The script will find the existing user and upgrade them to ADMIN role.

## 📋 Step 2: Run Database Migration

If you haven't created the `SiteSettings` table yet:

```bash
npx prisma migrate dev --name add_site_settings
npx prisma generate
```

Or simply run:

```bash
npm run db:push
```

## 📋 Step 3: Access Admin Panel

1. Open the application in your browser: `http://localhost:3000`
2. Go to the login page: `http://localhost:3000/login`
3. Log in with the admin credentials you created:
   - Email: (the email you created)
   - Password: (the password you created)

4. After logging in, you will be automatically redirected to the `/admin` page.

## 🔧 Admin Panel Pages

- **Admin Dashboard:** `/admin` - General statistics and quick access
- **Admin Settings:** `/admin/settings` - Site settings, content, design, subscriptions, APIs
- **Admin Users:** `/admin/users` - User management
- **Admin Subscriptions:** `/admin/subscriptions` - Subscription management
- **Admin Payment Failures:** `/admin/payment-failures` - Payment failure tracking

## ⚠️ Security Notes

1. **Change your password after first login!**
2. Keep admin user credentials secure
3. Use strong passwords in production environment
4. Limit admin access

## 🛠️ Manual SQL Admin Creation

If the script doesn't work, you can update the user role directly via Prisma:

```bash
npx tsx -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.user.update({
  where: { email: 'your-email@example.com' },
  data: { role: 'ADMIN' }
}).then(u => console.log('Updated:', u.email)).finally(() => prisma.\$disconnect());
```

## ❓ Troubleshooting

### "Cannot access admin panel"
- Ensure the user's role is ADMIN
- Clear the token: `localStorage.removeItem('token')` (in browser console)
- Log in again

### "Script not working"
- Ensure Node.js is installed
- Ensure Prisma client is generated: `npm run db:generate`
- Verify DATABASE_URL is correct in .env file
- Check that the database is running and accessible

### "Permission denied error"
- Check database connection
- Ensure MongoDB cluster is accessible
- Verify IP whitelist includes your current IP
- Check database user credentials

