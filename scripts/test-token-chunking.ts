/**
 * Test script for token-based chunking
 * Usage: npx tsx scripts/test-token-chunking.ts
 */

import { chunkTextByTokens, getTokenCount, chunkText } from "../lib/token-utils";

// Test text samples
const shortText = "This is a short test text.";

const mediumText = `
Artificial intelligence (AI) is a branch of science that aims to develop human-like thinking and learning capabilities in computers. 
Modern AI systems can solve complex problems using machine learning and deep learning techniques.
Chatbots are one of the most common use cases of AI in customer service.
RAG (Retrieval Augmented Generation) systems enable AI models to provide more accurate answers by retrieving relevant information from a knowledge base.
`;

const longText = `
Retrieval Augmented Generation (RAG) is an advanced technique used to improve the accuracy of large language models (LLMs).
This system allows the model to search and find relevant information sources before responding.

The main components of the RAG system are:

1. Data Preparation: Texts in the knowledge base are processed and divided into chunks. Each chunk is optimized to preserve its semantic content.
   Using token-based chunking at this stage provides more accurate results compared to character-based chunking.

2. Embedding Creation: Vector representations (embeddings) are created for each chunk. Different embedding models such as OpenAI, Gemini, or Sentence Transformers
   can be used. Each model has its own advantages and disadvantages.

3. Vector Database: The generated embeddings are stored in MongoDB. Cosine similarity is computed in application code for semantic search.
   MongoDB Atlas Vector Search can be enabled for improved performance at scale.

4. Semantic Search: When a user query arrives, the query is also converted to an embedding and the most relevant chunks are found
   in the vector database using cosine similarity.

5. Context Building: The found chunks are provided as context to the AI model. The model uses this context to produce more accurate
   and informative responses.

Chunking strategies directly affect the performance of the RAG system. Very large chunks may contain unnecessary information,
while very small chunks may not provide enough context. The optimal chunk size is typically between 200-300 tokens.

The overlap mechanism is also important. Using 15-20% overlap between chunks prevents information loss at chunk boundaries.
Token-based chunking provides more consistent chunk sizes compared to character-based chunking because different languages and
characters correspond to different numbers of tokens.
`;

console.log("=== TOKEN-BASED CHUNKING TEST ===\n");

// Test 1: Short text
console.log("1. SHORT TEXT TEST");
console.log(`Original text: "${shortText}"`);
console.log(`Token count: ${getTokenCount(shortText)}`);
const shortChunks = chunkTextByTokens(shortText, 250, 50);
console.log(`Chunks: ${shortChunks.length}`);
console.log("");

// Test 2: Medium text
console.log("2. MEDIUM TEXT TEST");
console.log(`Token count: ${getTokenCount(mediumText)}`);
const mediumChunks = chunkTextByTokens(mediumText, 250, 50);
console.log(`Chunks: ${mediumChunks.length}`);
mediumChunks.forEach((chunk, i) => {
    console.log(`  Chunk ${i + 1}: ${getTokenCount(chunk)} tokens`);
});
console.log("");

// Test 3: Long text with different parameters
console.log("3. LONG TEXT TEST - Different Parameters");
console.log(`Token count: ${getTokenCount(longText)}`);

console.log("\n  a) 250 tokens/chunk, 50 overlap (20%):");
const longChunks1 = chunkTextByTokens(longText, 250, 50);
console.log(`     Chunks: ${longChunks1.length}`);
longChunks1.forEach((chunk, i) => {
    console.log(`     Chunk ${i + 1}: ${getTokenCount(chunk)} tokens`);
});

console.log("\n  b) 200 tokens/chunk, 30 overlap (15%):");
const longChunks2 = chunkTextByTokens(longText, 200, 30);
console.log(`     Chunks: ${longChunks2.length}`);
longChunks2.forEach((chunk, i) => {
    console.log(`     Chunk ${i + 1}: ${getTokenCount(chunk)} tokens`);
});

console.log("\n  c) 300 tokens/chunk, 60 overlap (20%):");
const longChunks3 = chunkTextByTokens(longText, 300, 60);
console.log(`     Chunks: ${longChunks3.length}`);
longChunks3.forEach((chunk, i) => {
    console.log(`     Chunk ${i + 1}: ${getTokenCount(chunk)} tokens`);
});

// Test 4: Comparison with character-based chunking
console.log("\n4. COMPARISON: Token-based vs Character-based");
console.log(`Text token count: ${getTokenCount(longText)}`);

const tokenChunks = chunkTextByTokens(longText, 250, 50);
const charChunks = chunkText(longText, 1000, 100);

console.log(`\n  Token-based (250 tokens, 50 overlap):`);
console.log(`    Chunks: ${tokenChunks.length}`);
tokenChunks.forEach((chunk, i) => {
    console.log(`    Chunk ${i + 1}: ${getTokenCount(chunk)} tokens, ${chunk.length} chars`);
});

console.log(`\n  Character-based (1000 chars, 100 overlap):`);
console.log(`    Chunks: ${charChunks.length}`);
charChunks.forEach((chunk, i) => {
    console.log(`    Chunk ${i + 1}: ${getTokenCount(chunk)} tokens, ${chunk.length} chars`);
});

// Test 5: Sentence preservation
console.log("\n5. SENTENCE PRESERVATION TEST");
const testText = "First sentence here. Second sentence coming now. There is also a third sentence. Fourth and final sentence!";
console.log(`Text: "${testText}"`);
console.log(`Token count: ${getTokenCount(testText)}`);

const withPreservation = chunkTextByTokens(testText, 20, 5, true);
const withoutPreservation = chunkTextByTokens(testText, 20, 5, false);

console.log(`\n  With sentence preservation:`);
withPreservation.forEach((chunk, i) => {
    console.log(`    Chunk ${i + 1} (${getTokenCount(chunk)} tokens): "${chunk}"`);
});

console.log(`\n  Without sentence preservation:`);
withoutPreservation.forEach((chunk, i) => {
    console.log(`    Chunk ${i + 1} (${getTokenCount(chunk)} tokens): "${chunk}"`);
});

console.log("\n=== TEST COMPLETE ===");
