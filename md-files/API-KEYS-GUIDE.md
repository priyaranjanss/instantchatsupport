# How to Get and Configure API Keys

## Required API Keys

You need to update these API keys in your.env file:

---

## 1. DATABASE_URL (MongoDB)

### MongoDB Atlas (Free Cloud)

1. **Create an account:**
   - https://www.mongodb.com/cloud/atlas

2. **Create a cluster:**
   - Choose the free (M0) tier
   - Select a cloud provider and region

3. **Get Connection String:**
   - Go to Database > Connect > Drivers
   - Copy the connection string

4. **Update.env file:**
   ```env
   DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority"
   ```

---

## 2. Chat and embedding keys

Tenants do not bring their own keys; the platform uses one app-wide configuration (see [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md)):

```env
CHAT_PROVIDER=groq            # groq | openai | openrouter
CHAT_API_KEY=...
CHAT_MODEL=openai/gpt-oss-120b
EMBEDDING_PROVIDER=groq       # groq | openai | openrouter | gemini | sentence-transformers
EMBEDDING_API_KEY=            # optional, falls back to CHAT_API_KEY
EMBEDDING_MODEL=nomic-embed-text-v1_5
```

Get a key from your provider: https://console.groq.com/keys, https://platform.openai.com/api-keys or https://openrouter.ai/keys. Never share the key and set a usage limit.

---

## 3. Razorpay keys (Optional)

Razorpay handles subscription payments (INR). You can skip this for now.

1. Create an account at https://dashboard.razorpay.com/signup
2. Settings -> API Keys -> generate **test** keys
3. Add to `.env`:
   ```env
   RAZORPAY_KEY_ID="rzp_test_..."
   RAZORPAY_KEY_SECRET="..."
   NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_..."
   RAZORPAY_WEBHOOK_SECRET="..."
   ```
4. Webhook: add `https://<your-domain>/api/razorpay/webhook` in Razorpay Settings -> Webhooks and use the secret you choose as `RAZORPAY_WEBHOOK_SECRET`.

---

## 4. JWT_SECRET

This is a secure password you set yourself:

```env
JWT_SECRET="your-very-secret-password-must-be-at-least-32-characters-long"
```

**Recommendations:**
- At least 32 characters
- Mix of letters, numbers, special characters
- Must be changed in production!

**To generate randomly:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Minimum Setup (For Testing)

To test chatbot features only:

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/ICS?retryWrites=true&w=majority"
JWT_SECRET="test-secret-key-minimum-32-characters-long"
CHAT_PROVIDER="groq"
CHAT_API_KEY="your-chat-api-key"
CHAT_MODEL="openai/gpt-oss-120b"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

You can add Razorpay later.

---

## Test Your.env File

1. **Open.env file:**
   ```bash
   # Windows
   notepad.env
   
   # Mac/Linux
   nano.env
   ```

2. **Update values**

3. **Start the application:**
   ```bash
   npm run dev
   ```

4. **Check console for errors**

---

## Common Issues

### "DATABASE_URL is not defined"
- Is.env file in project root? (same directory as package.json)
- Is the filename exactly `.env`?
- Check for typos in variable names

### "Invalid API key" from the AI provider
- Was `CHAT_API_KEY` copied correctly, and does it match `CHAT_PROVIDER`?
- Is billing/quota active?
- Check for extra spaces or quotes

### "Cannot connect to database"
- Is MongoDB cluster running (whitelist your IP)?
- Is the password correct?
- Was the database name specified correctly?
- Check connection string format

### "JWT_SECRET must be at least 32 characters"
- Make sure JWT_SECRET is at least 32 characters long
- Generate a new one using the command above

---

## Store Order Lookups (STORE_INTEGRATIONS_ENABLED)

Store order lookups are disabled by default (`STORE_INTEGRATIONS_ENABLED = false` in `app/api/ai/chat/route.ts`). Before re-enabling:

- Every order disclosure must pass `verifyOrderOwnership` in `lib/store-catalog.ts` — the visitor's billing email must match the order, and email-only searches additionally require a second factor (last 4 digits of the phone or the billing PIN/postcode) collected through the chat.
- The guard is enforced in code, not via prompt instructions; lookups without proof fail closed (no order data reaches the model).
- Only sanitized summary fields are ever passed back to the AI.

---

## Help

If you encounter issues:
1. Are there quotes in.env file? (Should be: `KEY="value"`)
2. Are there spaces at end of lines?
3. Were keys copied correctly?
4. Check for special characters that might need escaping

**Correct Format Example:**
```env
KEY="value"
KEY_WITH_NUMBERS="value123"
```

**Wrong Format:**
```env
KEY = value (no quotes)
KEY= "value" (space before quote)
KEY=value (no quotes, might work but not recommended)
```

---

## You're Ready!

After configuring your.env file:

```bash
npm install
npm run db:generate
npm run db:push
npm run dev
```

Go to http://localhost:3000 and test!

---

## Additional Resources

- **Groq Documentation**: https://console.groq.com/docs
- **Razorpay Documentation**: https://razorpay.com/docs
- **MongoDB Documentation**: https://www.mongodb.com/docs/
