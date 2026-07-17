# Supabase Database Setup Guide

## 1. Checking Supabase Connection String

In Supabase dashboard:
1. Go to Project Settings > Database
2. Go to the Connection String section
3. Select the "URI" format
4. Copy the connection string

## 2. Add to .env File

Add to your `.env` file in the following format:

```env
DATABASE_URL="postgresql://postgres:postgres@db.faxjmkufrcvdyhxpjxxz.supabase.co:5432/postgres?sslmode=require"
```

**Important:** 
- Add the SSL parameter: `?sslmode=require`
- Or use Supabase's connection pooling URL (port 6543)

## 3. Connection Pooling URL (Alternative)

URL obtained from Supabase's "Connection Pooling" section:

```env
DATABASE_URL="postgresql://postgres.faxjmkufrcvdyhxpjxxz:postgres@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require"
```

## 4. Setting Up the Database

After successful connection:

```bash
npx prisma generate
npx prisma db push
```

## 5. Troubleshooting

- Make sure the Supabase project is active
- Check firewall settings
- Ensure the username and password in the connection string are correct
