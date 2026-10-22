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

## 2. OPENAI_API_KEY

### Step by Step:

1. **Create OpenAI Account:**
   - https://platform.openai.com/signup

2. **Get API Key:**
   - https://platform.openai.com/api-keys
   - Click "Create new secret key"
   - Copy the key (shown ONLY ONCE!)

3. **Add Credits:**
   - https://platform.openai.com/account/billing
   - Add at least $5 credit (for first use)

4. **Paste into.env file:**
   ```env
   OPENAI_API_KEY="sk-proj-abc123XYZ..."
   ```

### Important:
- API key should start with `sk-` or `sk-proj-`
- Never share your key
- Set usage limits (e.g., max $10/month)

---

## 3. STRIPE_SECRET_KEY (Optional)

Stripe is required for payment system. You can skip this for now.

### How to Get:

1. **Stripe Account:**
   - https://dashboard.stripe.com/register

2. **API Keys:**
   - https://dashboard.stripe.com/test/apikeys
   - Copy **Secret key** (sk_test_...)
   - Copy **Publishable key** (pk_test_...)

3. **Update.env file:**
   ```env
   STRIPE_SECRET_KEY="sk_test_..."
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
   ```

### Webhook Secret:
Using Stripe CLI:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the webhook secret and add it to.env as `STRIPE_WEBHOOK_SECRET`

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
OPENAI_API_KEY="sk-your-openai-key-here"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

You can add Stripe later.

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

### "OpenAI API error: Invalid API key"
- Was the key copied correctly?
- Does the key start with `sk-`?
- Is billing active?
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

- **OpenAI Documentation**: https://platform.openai.com/docs
- **Stripe Documentation**: https://stripe.com/docs
- **MongoDB Documentation**: https://www.mongodb.com/docs/
