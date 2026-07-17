-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add vector columns to knowledge_base table
ALTER TABLE "knowledge_base" ADD COLUMN IF NOT EXISTS "embedding" vector(1536);
ALTER TABLE "knowledge_base" ADD COLUMN IF NOT EXISTS "chunk_index" INTEGER;
ALTER TABLE "knowledge_base" ADD COLUMN IF NOT EXISTS "source_url" TEXT;
ALTER TABLE "knowledge_base" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS "knowledge_base_chatbot_id_idx" ON "knowledge_base"("chatbot_id");
CREATE INDEX IF NOT EXISTS "knowledge_base_is_active_idx" ON "knowledge_base"("is_active");
CREATE INDEX IF NOT EXISTS "knowledge_base_chatbot_id_is_active_idx" ON "knowledge_base"("chatbot_id", "is_active");

-- Create vector similarity search index (IVFFlat for faster searches on large datasets)
-- Using cosine distance for semantic similarity
CREATE INDEX IF NOT EXISTS "knowledge_base_embedding_idx" ON "knowledge_base" 
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Note: For smaller datasets (<100k rows), you can use: USING hnsw (embedding vector_cosine_ops)
-- HNSW is faster but uses more memory


