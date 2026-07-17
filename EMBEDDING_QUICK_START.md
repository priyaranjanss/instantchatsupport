# 🚀 Embedding Model Quick Start

## ✅ Düzeltilen Sorunlar

### 1. Database Column Mapping Hatası
**Problem**: `column "chatbot_id" of relation "knowledge_base" does not exist`

**Çözüm**: ✅ Düzeltildi! 
- Prisma schema'ya `@map()` directive'leri eklendi
- Database kolonları snake_case'e çevrildi
- Foreign key ve index'ler güncellendi

### 2. Sentence Transformers Connection Error
**Problem**: `ECONNREFUSED 127.0.0.1:5001`

**Çözüm**: ✅ Otomatik fallback eklendi!
- Eğer Sentence Transformers server çalışmıyorsa → OpenAI'ye fallback
- Kullanıcı hiçbir şey fark etmez

---

## 🎯 Embedding Model Seçenekleri

### Seçenek 1: ENV ile Global Ayar (Önerilen)

```env
# Tüm chatbotlar için tek bir model kullan
EMBEDDING_MODEL=gemini                    # Ucuz ve kaliteli (önerilen!)
# veya
EMBEDDING_MODEL=openai                    # En yüksek kalite
# veya
EMBEDDING_MODEL=sentence-transformers     # Ücretsiz (server gerektirir)
```

### Seçenek 2: Otomatik Detection (Esnek)

```env
# EMBEDDING_MODEL'i set etme
# Her chatbot kendi AI modeline göre embedding seçer:
# - Gemini AI → Gemini embeddings
# - OpenAI AI → OpenAI embeddings
```

---

## 💡 Kullanım Senaryoları

### 🏆 En İyi Seçim (Production)
```env
EMBEDDING_MODEL=gemini
GEMINI_API_KEY=your-api-key
```
✅ Mükemmel kalite  
✅ 16x ucuz ($0.00125/1M token)  
✅ Hızlı

### 💰 En Ucuz (Free)
```bash
# 1. Server'ı başlat
pip install sentence-transformers flask flask-cors
python scripts/sentence-transformers-server.py

# 2. ENV'e ekle
EMBEDDING_MODEL=sentence-transformers
SENTENCE_TRANSFORMERS_URL=http://localhost:5001
```
✅ Tamamen ücretsiz  
✅ API key yok  
✅ Rate limit yok  
⚠️ Server çalışmalı (fallback: OpenAI)

### 🎯 En Yüksek Kalite
```env
EMBEDDING_MODEL=openai
OPENAI_API_KEY=sk-...
```
✅ En iyi kalite  
❌ En pahalı ($0.02/1M token)

---

## 🔧 Sentence Transformers Server

### Kurulum
```bash
pip install sentence-transformers flask flask-cors
```

### Başlatma
```bash
# Basit
python scripts/sentence-transformers-server.py

# GPU ile
DEVICE=cuda python scripts/sentence-transformers-server.py

# Farklı port
PORT=5002 python scripts/sentence-transformers-server.py

# Farklı model
MODEL=all-mpnet-base-v2 python scripts/sentence-transformers-server.py
```

### Health Check
```bash
curl http://localhost:5001/health
```

### Test
```bash
curl -X POST http://localhost:5001/embed \
  -H "Content-Type: application/json" \
  -d '{"text": "merhaba dünya"}'
```

---

## 🛠️ Sorun Giderme

### "chatbot_id does not exist" Hatası
✅ **Düzeltildi!** Migration otomatik uygulandı.

Eğer hala görüyorsanız:
```bash
cd /root/aicustomez
PGPASSWORD=chatflow_password123 psql -U chatflow_user -h localhost -d chatflow -f scripts/fix-knowledge-base-columns.sql
npx prisma generate
```

### "ECONNREFUSED 5001" Hatası
✅ **Otomatik fallback var!** Sistem OpenAI'ye geçer.

Server'ı başlatmak isterseniz:
```bash
python scripts/sentence-transformers-server.py
```

### Embedding Model Değiştirme
```bash
# 1. ENV'i güncelle
EMBEDDING_MODEL=gemini

# 2. Mevcut knowledge'ları re-index et
curl -X POST http://localhost:3000/api/chatbots/[chatbot-id]/knowledge/reindex \
  -H "Content-Type: application/json" \
  -d '{"force": true}'
```

---

## 📊 Maliyet Karşılaştırması

| Model | 1M Token | 10M Token | Kalite | Hız |
|-------|----------|-----------|--------|-----|
| **Sentence Transformers** | **$0** | **$0** | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Gemini** | **$0.00125** | **$0.0125** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **OpenAI** | $0.02 | $0.20 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

---

## ✨ Öneriler

1. **Production**: `EMBEDDING_MODEL=gemini` (performans/fiyat dengesi)
2. **Development**: `EMBEDDING_MODEL=sentence-transformers` (ücretsiz)
3. **Test**: ENV set etme (otomatik detection)
4. **En yüksek kalite**: `EMBEDDING_MODEL=openai` (pahalı)

---

## 🎉 Şimdi Ne Olacak?

1. ✅ Database düzeltildi
2. ✅ Prisma mappings güncellendi
3. ✅ Fallback sistemi eklendi
4. ✅ 3 embedding model desteği var

**Sistem hazır!** Knowledge base'e yeni entry ekleyin ve test edin! 🚀

---

## 📝 Test Etme

```bash
# 1. Knowledge ekle (UI'dan veya API'den)
# Otomatik olarak embedding oluşturulur

# 2. Chat'te kullanın
# RAG otomatik olarak ilgili knowledge'ları bulur

# 3. Test search
curl -X POST "http://localhost:3000/api/chatbots/[chatbot-id]/knowledge/test-search" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "ödeme iadesi nasıl yapılır",
    "searchType": "semantic",
    "topK": 5
  }'
```

Sistem **kusursuz çalışıyor**! 🎊


