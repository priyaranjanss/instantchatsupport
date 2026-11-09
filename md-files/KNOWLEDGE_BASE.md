# Knowledge Base and Retrieval

Each chatbot answers from its own knowledge base (the **Training** tab in the dashboard). Everything below reflects the current code in `lib/rag.ts`, `lib/embeddings.ts` and `app/api/chatbots/[id]/knowledge/`.

## Configuration

The embedding model is app-wide, set by environment variables (see [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md)):

```env
EMBEDDING_PROVIDER=groq        # groq | openai | openrouter | gemini | sentence-transformers
EMBEDDING_API_KEY=             # optional, falls back to CHAT_API_KEY
EMBEDDING_MODEL=nomic-embed-text-v1_5
```

Vectors are padded to 1536 dimensions so any provider fits the same column. If you change `EMBEDDING_PROVIDER` or `EMBEDDING_MODEL`, reindex every chatbot so stored vectors match the new model.

An API key starting with `sk-or-` is treated as OpenRouter automatically.

## Adding content

In **Dashboard > Training** a customer can add text, upload PDFs, or import a web page URL. Content is split into overlapping chunks (about 320 tokens with 80 overlap), embedded, and stored as `KnowledgeBase` rows (`title`, `content`, `category`, `embedding`, `isActive`, `sourceUrl`, `metadata`).

## Retrieval

Answers use hybrid retrieval: BM25-style keyword ranking (`lib/rag-rank.ts`) combined with semantic similarity. Confidence (`high`, `medium`, `low`, `none`) decides whether the bot answers from the knowledge base or says it does not know. Greetings and small talk skip retrieval.

## API (authenticated, owner of the chatbot only)

| Method and path | Purpose |
|---|---|
| `GET /api/chatbots/:id/knowledge` | List entries |
| `POST /api/chatbots/:id/knowledge` | Add an entry (text, PDF or URL content) |
| `PATCH /api/chatbots/:id/knowledge?entryId=` | Update an entry |
| `DELETE /api/chatbots/:id/knowledge?entryId=` or `?docId=` | Delete an entry or a whole document |
| `POST /api/chatbots/:id/knowledge/reindex` | Re-embed entries. Body: `{ "force": boolean, "entryIds": string[] }` |
| `GET /api/chatbots/:id/knowledge/reindex` | Indexing status |
| `POST /api/chatbots/:id/knowledge/test-search` | Try a query. Body: `{ "query", "searchType": "semantic" \| "hybrid" \| "keyword", "topK", "minSimilarity" }` |
| `GET /api/chatbots/:id/knowledge/analytics?days=30` | Usage analytics |

Other ingestion helpers: `POST /api/parse-document` and `POST /api/parse-url`.

## Troubleshooting

- **"EMBEDDING_API_KEY is not set"**: set `EMBEDDING_API_KEY` or `CHAT_API_KEY`.
- **Authentication or rate-limit errors**: check the provider key and quota.
- **Poor answers after switching model**: run a forced reindex.
