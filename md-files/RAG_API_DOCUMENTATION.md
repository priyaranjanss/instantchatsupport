# 📚 RAG System API Documentation

Complete API reference for the Knowledge Base RAG system.

---

## 🔐 Authentication

All endpoints require Bearer token authentication:

```bash
Authorization: Bearer YOUR_TOKEN
```

---

## 📋 Knowledge Base Endpoints

### 1. List Knowledge Entries

**GET** `/api/chatbots/[chatbotId]/knowledge`

Get all knowledge base entries for a chatbot.

**Response:**
```json
[
  {
    "id": "entry-id",
    "chatbotId": "chatbot-id",
    "title": "Return Policy",
    "content": "You can return products within 14 days...",
    "category": "Policies",
    "isActive": true,
    "chunkIndex": null,
    "sourceUrl": null,
    "metadata": {
      "embedding_model": "openai",
      "embedding_version": "text-embedding-3-small",
      "embedding_created_at": "2026-01-27T19:00:00Z"
    },
    "createdAt": "2026-01-27T19:00:00Z",
    "updatedAt": "2026-01-27T19:00:00Z"
  }
]
```

---

### 2. Create Knowledge Entry

**POST** `/api/chatbots/[chatbotId]/knowledge`

Create a new knowledge base entry. Automatically creates embeddings.

**Request Body:**
```json
{
  "title": "Shipping Times",
  "content": "Products ship within 2-3 business days. Delivery takes 3-5 business days.",
  "category": "Shipping",
  "isActive": true,
  "sourceUrl": "https://yoursite.com/shipping",
  "language": "en"
}
```

**Features:**
- ✅ Automatic embedding creation (OpenAI or Gemini based on chatbot's AI model)
- ✅ Automatic chunking for large content (>1000 chars)
- ✅ Metadata tracking (model, version, timestamp)
- ✅ Retry logic with exponential backoff

**Response:**
```json
{
  "id": "new-entry-id",
  "chatbotId": "chatbot-id",
  "title": "Shipping Times",
  "content": "Products ship within 2-3 business days...",
  "category": "Shipping",
  "isActive": true,
  "metadata": {
    "embedding_model": "openai",
    "embedding_version": "text-embedding-3-small",
    "embedding_created_at": "2026-01-27T19:30:00Z",
    "content_length": 95,
    "language": "en"
  },
  "createdAt": "2026-01-27T19:30:00Z",
  "updatedAt": "2026-01-27T19:30:00Z"
}
```

**If Chunked:**
```json
{
  "entries": [
    { "id": "chunk-1", "title": "Long Content (Part 1/3)" },
    { "id": "chunk-2", "title": "Long Content (Part 2/3)" },
    { "id": "chunk-3", "title": "Long Content (Part 3/3)" }
  ],
  "chunked": true,
  "count": 3
}
```

---

### 3. Update Knowledge Entry

**PATCH** `/api/chatbots/[chatbotId]/knowledge?entryId=ENTRY_ID`

Update an existing knowledge base entry. **Automatically re-creates embedding if title or content changed.**

**Request Body:**
```json
{
  "title": "Updated Shipping Times",
  "content": "New content with updated information...",
  "category": "Shipping",
  "isActive": true
}
```

**Smart Re-Embedding:**
- ✅ If `title` or `content` changed → Re-creates embedding
- ✅ If only `category` or `isActive` changed → No re-embedding (saves cost)
- ✅ Updates metadata with new embedding timestamp

**Response:**
```json
{
  "id": "entry-id",
  "title": "Updated Shipping Times",
  "content": "New content...",
  "metadata": {
    "embedding_model": "openai",
    "embedding_version": "text-embedding-3-small",
    "embedding_updated_at": "2026-01-27T20:00:00Z"
  },
  "updatedAt": "2026-01-27T20:00:00Z"
}
```

---

### 4. Delete Knowledge Entry

**DELETE** `/api/chatbots/[chatbotId]/knowledge?entryId=ENTRY_ID`

Delete a knowledge base entry.

**Response:**
```json
{
  "success": true
}
```

---

## 🔄 Bulk Operations

### 5. Bulk Re-Index

**POST** `/api/chatbots/[chatbotId]/knowledge/reindex`

Create embeddings for entries that don't have them, or re-create all embeddings.

**Request Body:**
```json
{
  "force": false,
  "entryIds": []
}
```

**Parameters:**
- `force` (boolean): If `true`, re-creates embeddings for ALL entries (even if they have embeddings)
- `entryIds` (array): If provided, only re-indexes specific entries

**Response:**
```json
{
  "success": true,
  "reindexed": 15,
  "skipped": 0,
  "errors": 2,
  "total": 17,
  "embeddingModel": "openai",
  "errorDetails": [
    {
      "entryId": "failed-entry-1",
      "title": "Failed Entry",
      "error": "Rate limit exceeded"
    }
  ]
}
```

---

### 6. Get Re-Index Status

**GET** `/api/chatbots/[chatbotId]/knowledge/reindex`

Get statistics about embeddings coverage.

**Response:**
```json
{
  "totalEntries": 50,
  "withEmbeddings": 45,
  "withoutEmbeddings": 5,
  "percentage": 90,
  "embeddingModel": "openai"
}
```

---

## 📊 Analytics & Metrics

### 7. Get Analytics

**GET** `/api/chatbots/[chatbotId]/knowledge/analytics?days=30`

Get comprehensive knowledge base analytics.

**Query Parameters:**
- `days` (number): Number of days to analyze (default: 30)

**Response:**
```json
{
  "overview": {
    "totalEntries": 50,
    "activeEntries": 48,
    "withEmbeddings": 45,
    "withoutEmbeddings": 5,
    "embeddingCoverage": 90
  },
  "usage": {
    "conversations": 1250,
    "botMessages": 3800,
    "period": "Last 30 days"
  },
  "embeddings": {
    "models": [
      { "model": "openai", "count": 40 },
      { "model": "gemini", "count": 5 }
    ]
  },
  "categories": [
    { "category": "Shipping", "count": 15 },
    { "category": "Returns", "count": 10 },
    { "category": "Uncategorized", "count": 25 }
  ],
  "recentlyUpdated": [
    {
      "id": "entry-1",
      "title": "Recent Update",
      "updatedAt": "2026-01-27T19:00:00Z",
      "hasEmbedding": true,
      "embeddingModel": "openai"
    }
  ]
}
```

---

### 8. Track Knowledge Usage

**POST** `/api/chatbots/[chatbotId]/knowledge/analytics`

Track which knowledge entries were used in a chat response.

**Request Body:**
```json
{
  "entryIds": ["entry-1", "entry-2"],
  "query": "How long does shipping take?",
  "similarityScores": [0.85, 0.72]
}
```

**Response:**
```json
{
  "success": true
}
```

**Note:** This endpoint is automatically called by the chat API when knowledge is used.

---

## 🔍 Test Search

### 9. Test Search

**POST** `/api/chatbots/[chatbotId]/knowledge/test-search`

Test semantic search from dashboard. Great for debugging and quality assurance.

**Request Body:**
```json
{
  "query": "How do I return a product?",
  "searchType": "semantic",
  "topK": 5,
  "minSimilarity": 0.5
}
```

**Search Types:**
- `semantic` - Pure RAG semantic search (default)
- `hybrid` - Semantic + keyword search combined
- `keyword` - Classic keyword-only search

**Response:**
```json
{
  "success": true,
  "query": "How do I return a product?",
  "searchMethod": "semantic",
  "embeddingModel": "openai",
  "results": [
    {
      "id": "entry-1",
      "title": "Return Policy",
      "content": "You can return products within 14 days...",
      "category": "Policies",
      "similarity": 0.89,
      "similarityPercentage": 89,
      "qualityRating": "high",
      "hasEmbedding": true
    },
    {
      "id": "entry-2",
      "title": "Refund Process",
      "content": "Refunds are processed within 5-7 business days...",
      "category": "Policies",
      "similarity": 0.72,
      "similarityPercentage": 72,
      "qualityRating": "high",
      "hasEmbedding": true
    }
  ],
  "statistics": {
    "totalResults": 5,
    "avgSimilarity": 0.78,
    "avgSimilarityPercentage": 78,
    "qualityDistribution": {
      "high": 3,
      "medium": 2,
      "low": 0
    }
  }
}
```

**Quality Ratings:**
- `high`: similarity >= 0.7 (70%)
- `medium`: similarity >= 0.5 (50%)
- `low`: similarity < 0.5 (50%)

---

## 🤖 Chat Integration

The RAG system is automatically integrated into the chat API. No changes needed on your end!

### How It Works:

1. **User sends message** → Chat API receives query
2. **Semantic search** → Creates embedding for query, searches by cosine similarity
3. **Context building** → Top 5 relevant knowledge entries selected
4. **AI response** → AI generates response using knowledge context
5. **Usage tracking** → Records which knowledge was used (for analytics)

### Fallback Behavior:

```
1. Try semantic search (RAG)
   ↓ (if fails or no results)
2. Try keyword search
   ↓ (if still no results)
3. AI responds without knowledge context
```

---

## 🔧 Configuration

### Environment Variables

```env
# Required for embeddings
OPENAI_API_KEY=sk-...          # For OpenAI embeddings
GEMINI_API_KEY=...             # For Gemini embeddings

# Database (MongoDB with Atlas Vector Search support)
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/chatflow?retryWrites=true&w=majority
```

### Chatbot Settings

The embedding model is automatically chosen based on chatbot's `aiModel`:

- `gemini-*` models → Use Gemini embeddings
- All other models → Use OpenAI embeddings

---

## ⚡ Performance & Costs

### Embedding Costs

| Provider | Model | Cost | Dimensions |
|----------|-------|------|------------|
| OpenAI | text-embedding-3-small | $0.00002 per 1K tokens | 1536 |
| Gemini | embedding-001 | Free (with quotas) | 768→1536 |

### Search Performance

| Operation | Latency | Notes |
|-----------|---------|-------|
| Semantic search | 200-500ms | Includes embedding + cosine similarity search |
| Keyword search | 50-100ms | Simple SQL LIKE query |
| Hybrid search | 250-600ms | Combined approach |

### Rate Limits

- **OpenAI**: 3,000 RPM (requests per minute)
- **Gemini**: 1,500 RPD (requests per day) on free tier

**Retry Logic:**
- 3 automatic retries with exponential backoff
- Max delay: 30 seconds
- Only retries on rate limit or network errors

---

## 🎯 Best Practices

### 1. Content Guidelines

```
✅ DO:
- Keep entries focused (1 topic per entry)
- Use clear, descriptive titles
- Include relevant keywords naturally
- Update entries regularly

❌ DON'T:
- Create duplicate entries
- Use overly generic titles
- Include irrelevant information
- Forget to activate entries (isActive: false)
```

### 2. Chunking Strategy

```
Automatic chunking when content > 1000 chars:
- Chunk size: 1000 characters
- Overlap: 100 characters
- Title preserved in each chunk
```

### 3. Search Quality

```
High quality results:
- Similarity >= 70% → Very relevant
- Similarity >= 50% → Relevant
- Similarity < 50% → May not be relevant

Tips to improve:
- Use descriptive titles and content
- Keep content focused and clear
- Regular re-indexing after updates
- Test search regularly
```

### 4. Maintenance

```bash
# Check embedding status
GET /api/chatbots/[id]/knowledge/reindex

# Re-index entries without embeddings
POST /api/chatbots/[id]/knowledge/reindex
{ "force": false }

# Force re-index all (after model change)
POST /api/chatbots/[id]/knowledge/reindex
{ "force": true }

# Test search quality
POST /api/chatbots/[id]/knowledge/test-search
{ "query": "your test query", "searchType": "semantic" }
```

---

## 🐛 Troubleshooting

### Embedding Not Created

**Problem:** New knowledge entry has no embedding

**Solutions:**
1. Check API keys are valid (`OPENAI_API_KEY` or `GEMINI_API_KEY`)
2. Check rate limits (may need to wait)
3. Use bulk re-index endpoint to retry
4. Check logs for specific error messages

### Low Search Quality

**Problem:** Search returns irrelevant results

**Solutions:**
1. Test with `test-search` endpoint to see similarity scores
2. Check if entries have embeddings (use analytics endpoint)
3. Re-index entries (`force: true`)
4. Improve content quality (clear, focused entries)
5. Try hybrid search instead of pure semantic

### Rate Limit Errors

**Problem:** "429 Too Many Requests" errors

**Solutions:**
1. Wait for rate limit reset (usually 1 minute)
2. Use batch operations instead of individual requests
3. Consider upgrading API plan
4. Retry logic will handle this automatically

---

## 📝 Examples

### Complete Workflow Example

```bash
# 1. Create knowledge entry
curl -X POST https://yourapi.com/api/chatbots/abc123/knowledge \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Shipping Policy",
    "content": "We ship worldwide. Delivery takes 5-7 business days.",
    "category": "Shipping"
  }'

# 2. Check embedding status
curl https://yourapi.com/api/chatbots/abc123/knowledge/reindex \
  -H "Authorization: Bearer YOUR_TOKEN"

# 3. Test search
curl -X POST https://yourapi.com/api/chatbots/abc123/knowledge/test-search \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "how long does delivery take?",
    "searchType": "semantic"
  }'

# 4. Update entry
curl -X PATCH "https://yourapi.com/api/chatbots/abc123/knowledge?entryId=entry123" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Shipping Policy",
    "content": "New shipping times: 3-5 business days"
  }'

# 5. Get analytics
curl "https://yourapi.com/api/chatbots/abc123/knowledge/analytics?days=7" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🎉 Summary

Your RAG system now has:

- ✅ Full CRUD operations (Create, Read, Update, Delete)
- ✅ Automatic embedding creation & re-creation
- ✅ Bulk re-indexing
- ✅ Search quality testing
- ✅ Usage analytics
- ✅ Retry logic & error handling
- ✅ Metadata tracking
- ✅ Multi-model support (OpenAI + Gemini)

**Happy chatbot building!** 🚀


