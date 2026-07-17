# localStorage Güvenlik Rehberi

## Mevcut Durum

### Saklanan Veriler:
1. **JWT Token** - `localStorage.getItem("token")`
   - ⚠️ **Yüksek Risk**: XSS saldırılarına açık
   
2. **User Info** - `chatflow_user_info_${chatbotId}`
   - Name, Email, Subject
   - ⚠️ **Orta Risk**: GDPR hassasiyeti
   
3. **Conversation ID** - `chatflow_conversation_${chatbotId}`
   - ✅ **Düşük Risk**: ID'ler genelde hassas değil
   
4. **Sound Setting** - `chatflow_sound_${chatbotId}`
   - ✅ **Düşük Risk**: Hassas değil

## Güvenlik İyileştirmeleri

### 1. Token için Öneriler:

#### Option A: HttpOnly Cookies (En Güvenli)
```javascript
// Backend
response.cookies.set('token', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict'
});
```

#### Option B: SessionStorage (Daha Güvenli)
```javascript
// Tarayıcı tab'ı kapanınca otomatik silinir
sessionStorage.setItem("token", token);
```

#### Option C: Şifreleme (Ekstra Katman)
```javascript
// Basit XOR şifreleme
function encrypt(data, key) {
  return btoa(data.split('').map((c, i) => 
    String.fromCharCode(c.charCodeAt(0) ^ key.charCodeAt(i % key.length))
  ).join(''));
}
```

### 2. Hassas Veriler için:

#### Email Şifreleme:
```javascript
// Email'i hash'leyebilirsiniz veya sadece domain'i saklayın
const emailHash = btoa(email.split('@')[0] + '***@' + email.split('@')[1]);
```

### 3. XSS Koruması:

- **Content Security Policy (CSP)** header'ı ekleyin
- **Input sanitization** yapın
- **HTTPS** kullanın

## localStorage Kullanım Best Practices

### ✅ Güvenli Kullanım:
- Tercihler (theme, language)
- UI state (sidebar collapsed)
- Non-sensitive IDs
- Cache veriler (public data)

### ❌ Güvenli OLMAYAN Kullanım:
- Passwords
- Credit card info
- Full JWT tokens (session info)
- Personal identifiers (SSN, etc.)
- API keys

## Önerilen Değişiklikler

### Kritik:
1. **Token'ı HttpOnly Cookie'ye taşı** - En yüksek öncelik
2. **CSP Header ekle** - XSS koruması
3. **Input validation** - Tüm user input'ları

### Önemli:
1. **Email'leri hash'le** - GDPR uyumluluğu
2. **Token expiration** kontrolü yap
3. **Auto-logout** implementasyonu

### İyileştirme:
1. **Encryption library** kullan (crypto-js)
2. **Secure flag** tüm cookie'lerde
3. **SameSite** cookie attribute


