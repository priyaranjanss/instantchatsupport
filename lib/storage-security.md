# localStorage Security Guide

## Current Status

### Stored Data:
1. **JWT Token** - `localStorage.getItem("token")`
   - ⚠️ **High Risk**: Vulnerable to XSS attacks
   
2. **User Info** - `chatflow_user_info_${chatbotId}`
   - Name, Email, Subject
   - ⚠️ **Medium Risk**: GDPR sensitivity
   
3. **Conversation ID** - `chatflow_conversation_${chatbotId}`
   - ✅ **Low Risk**: IDs are generally not sensitive
   
4. **Sound Setting** - `chatflow_sound_${chatbotId}`
   - ✅ **Low Risk**: Not sensitive

## Security Improvements

### 1. Recommendations for Token:

#### Option A: HttpOnly Cookies (Most Secure)
```javascript
// Backend
response.cookies.set('token', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict'
});
```

#### Option B: SessionStorage (More Secure)
```javascript
// Automatically deleted when browser tab closes
sessionStorage.setItem("token", token);
```

#### Option C: Encryption (Extra Layer)
```javascript
// Simple XOR encryption
function encrypt(data, key) {
  return btoa(data.split('').map((c, i) => 
    String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
  ).join(''));
}
```

### 2. For Sensitive Data:

#### Email Encryption:
```javascript
// You can hash the email or store only the domain
const emailHash = btoa(email.split('@')[0] + '***@' + email.split('@')[1]);
```

### 3. XSS Protection:

- Add **Content Security Policy (CSP)** header
- Perform **Input sanitization**
- Use **HTTPS**

## localStorage Best Practices

### ✅ Safe Usage:
- Preferences (theme, language)
- UI state (sidebar collapsed)
- Non-sensitive IDs
- Cache data (public data)

### ❌ UNSAFE Usage:
- Passwords
- Credit card info
- Full JWT tokens (session info)
- Personal identifiers (SSN, etc.)
- API keys

## Recommended Changes

### Critical:
1. **Move token to HttpOnly Cookie** - Highest priority
2. **Add CSP Header** - XSS protection
3. **Input validation** - All user inputs

### Important:
1. **Hash emails** - GDPR compliance
2. **Check token expiration**
3. **Implement auto-logout**

### Improvement:
1. **Use encryption library** (crypto-js)
2. **Secure flag** on all cookies
3. **SameSite** cookie attribute


