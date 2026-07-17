# Environment Variables Configuration

## Embedding Model Configuration

### EMBEDDING_MODEL

Controls which embedding model to use for RAG (Retrieval Augmented Generation) vector search.

**Options:**
- `openai` - Use OpenAI's text-embedding-3-small (1536 dimensions)
- `gemini` - Use Google Gemini's embedding-001 (768 dimensions, padded to 1536)
- `sentence-transformers` - Use local Sentence Transformers (self-hosted, free)

**Priority:**
1. If `EMBEDDING_MODEL` is set in ENV → Use that model for ALL chatbots
2. If not set → Auto-detect based on chatbot's AI model:
   - Chatbot uses Gemini → Use Gemini embeddings
   - Chatbot uses OpenAI → Use OpenAI embeddings
3. Default → OpenAI embeddings

**Example .env:**
```env
# Use OpenAI embeddings for all chatbots (regardless of AI model)
EMBEDDING_MODEL=openai

# Use Gemini embeddings for all chatbots
EMBEDDING_MODEL=gemini

# Use local Sentence Transformers (requires running the embedding server)
EMBEDDING_MODEL=sentence-transformers
SENTENCE_TRANSFORMERS_URL=http://localhost:5001

# Not set → Auto-detect based on chatbot's AI model
# EMBEDDING_MODEL=
```

---

## Sentence Transformers Setup (Optional)

If you want to use **free, self-hosted** embeddings:

### 1. Install Dependencies

```bash
pip install sentence-transformers flask flask-cors
```

### 2. Start Embedding Server

```bash
python scripts/sentence-transformers-server.py
```

**Options:**
```bash
# Use custom port
PORT=5002 python scripts/sentence-transformers-server.py

# Use different model
MODEL=all-mpnet-base-v2 python scripts/sentence-transformers-server.py

# Use GPU
DEVICE=cuda python scripts/sentence-transformers-server.py
```

### 3. Configure Environment

```env
EMBEDDING_MODEL=sentence-transformers
SENTENCE_TRANSFORMERS_URL=http://localhost:5001
```

### Available Models

- `all-MiniLM-L6-v2` (default) - 384 dim, fast, good quality
- `all-mpnet-base-v2` - 768 dim, best quality
- `paraphrase-multilingual-MiniLM-L12-v2` - Multilingual support
- `multi-qa-MiniLM-L6-cos-v1` - Optimized for Q&A

---

## API Keys

### OpenAI
```env
OPENAI_API_KEY=sk-...
```

### Gemini
```env
GEMINI_API_KEY=...
```

### Sentence Transformers
```env
SENTENCE_TRANSFORMERS_URL=http://localhost:5001
```

---

## Examples

### Scenario 1: All chatbots use OpenAI embeddings
```env
EMBEDDING_MODEL=openai
OPENAI_API_KEY=sk-...
```

### Scenario 2: All chatbots use Gemini embeddings
```env
EMBEDDING_MODEL=gemini
GEMINI_API_KEY=...
```

### Scenario 3: Auto-detect (each chatbot uses matching embedding)
```env
# Don't set EMBEDDING_MODEL
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
```
- GPT-4 chatbot → OpenAI embeddings
- Gemini chatbot → Gemini embeddings

### Scenario 4: Use free local embeddings
```env
EMBEDDING_MODEL=sentence-transformers
SENTENCE_TRANSFORMERS_URL=http://localhost:5001
```

---

## Migration

If you change `EMBEDDING_MODEL`, you need to re-index existing knowledge:

```bash
# Re-index all knowledge for a specific chatbot
curl -X POST http://localhost:3000/api/chatbots/[chatbot-id]/knowledge/reindex \
  -H "Content-Type: application/json" \
  -d '{"force": true}'

# Or use migration script
npx tsx scripts/migrate-knowledge-embeddings.ts --model sentence-transformers
```

---

## Cost Comparison

| Model | Cost | Speed | Quality | Notes |
|-------|------|-------|---------|-------|
| **OpenAI** | $0.02/1M tokens | Fast | Excellent | Best for production |
| **Gemini** | $0.00125/1M tokens | Fast | Excellent | 16x cheaper than OpenAI |
| **Sentence Transformers** | **FREE** | Medium | Good | Self-hosted, no API limits |

---

## Recommendations

- **Production**: Use Gemini (excellent quality, very cheap)
- **Development**: Use Sentence Transformers (free, no API keys needed)
- **Best Quality**: Use OpenAI (most expensive)
- **Flexibility**: Don't set `EMBEDDING_MODEL` (auto-detect per chatbot)


