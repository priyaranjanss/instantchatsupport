# AI configuration — six variables, app-wide. Tenants do not pick models or keys.

## Chat (visitor replies)

```env
CHAT_PROVIDER=groq
CHAT_API_KEY=gsk_...
CHAT_MODEL=openai/gpt-oss-120b
```

`CHAT_PROVIDER` is `groq`, `openai`, or `openrouter`.
`CHAT_MODEL` is that provider’s model id.

## Embeddings (knowledge search)

```env
EMBEDDING_PROVIDER=groq
EMBEDDING_API_KEY=gsk_...
EMBEDDING_MODEL=nomic-embed-text-v1_5
```

`EMBEDDING_PROVIDER` is `groq`, `openai`, `openrouter`, `gemini`, or `sentence-transformers`.
If `EMBEDDING_API_KEY` is omitted, `CHAT_API_KEY` is reused.

After changing `EMBEDDING_PROVIDER` or `EMBEDDING_MODEL`, reindex knowledge so stored vectors match the new model.

## Operational & security variables (non-AI)

Proxy/IP-trust (`TRUST_PROXY_HEADERS`, `TRUSTED_PROXY_DEPTH`, `IP_FALLBACK_SALT`), private upload storage (`UPLOAD_DIR`, `UPLOAD_SIGNING_SECRET`, `UPLOAD_URL_TTL_SECONDS`), and GST invoice company details (`COMPANY_NAME`, `COMPANY_GSTIN`, `COMPANY_GST_STATE`, `COMPANY_ADDRESS`) are documented in [.env.example](../.env.example) and [INSTALLATION.md](./INSTALLATION.md).
