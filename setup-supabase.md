# Supabase Veritabanı Kurulum Rehberi

## 1. Supabase Connection String Kontrolü

Supabase dashboard'da:
1. Project Settings > Database
2. Connection String bölümüne gidin
3. "URI" formatını seçin
4. Connection string'i kopyalayın

## 2. .env Dosyasına Ekleyin

`.env` dosyanıza şu formatta ekleyin:

```env
DATABASE_URL="postgresql://postgres:postgres@db.faxjmkufrcvdyhxpjxxz.supabase.co:5432/postgres?sslmode=require"
```

**Önemli:** 
- SSL parametresi ekleyin: `?sslmode=require`
- Veya Supabase'in connection pooling URL'ini kullanın (port 6543)

## 3. Connection Pooling URL (Alternatif)

Supabase'de "Connection Pooling" bölümünden alınan URL:

```env
DATABASE_URL="postgresql://postgres.faxjmkufrcvdyhxpjxxz:postgres@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require"
```

## 4. Veritabanını Kurma

Bağlantı başarılı olduktan sonra:

```bash
npx prisma generate
npx prisma db push
```

## 5. Sorun Giderme

- Supabase projesinin aktif olduğundan emin olun
- Firewall ayarlarını kontrol edin
- Connection string'deki kullanıcı adı ve şifrenin doğru olduğundan emin olun









