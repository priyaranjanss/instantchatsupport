/**
 * Test script for token-based chunking
 * Usage: npx tsx scripts/test-token-chunking.ts
 */

import { chunkTextByTokens, getTokenCount, chunkText } from "../lib/token-utils";

// Test text samples
const shortText = "Bu kısa bir test metnidir.";

const mediumText = `
Yapay zeka (AI), bilgisayarların insan benzeri düşünme ve öğrenme yeteneklerini geliştirmeyi amaçlayan bir bilim dalıdır. 
Modern AI sistemleri, makine öğrenimi ve derin öğrenme tekniklerini kullanarak karmaşık problemleri çözebilir.
Chatbot'lar, müşteri hizmetlerinde AI'ın en yaygın kullanım alanlarından biridir.
RAG (Retrieval Augmented Generation) sistemleri, AI modellerinin bilgi tabanından ilgili bilgileri alarak daha doğru cevaplar vermesini sağlar.
`;

const longText = `
Retrieval Augmented Generation (RAG) sistemi, büyük dil modellerinin (LLM) doğruluğunu artırmak için kullanılan gelişmiş bir tekniktir.
Bu sistem, modelin yanıt vermeden önce ilgili bilgi kaynaklarını aramasını ve bulmasını sağlar.

RAG sisteminin temel bileşenleri şunlardır:

1. Veri Hazırlama: Bilgi tabanındaki metinler işlenir ve chunk'lara bölünür. Her chunk, anlamsal içeriğini koruyacak şekilde optimize edilir.
   Bu aşamada token-based chunking kullanmak, karakter bazlı chunking'e göre daha doğru sonuçlar verir.

2. Embedding Oluşturma: Her chunk için vektorel temsiller (embeddings) oluşturulur. OpenAI, Gemini veya Sentence Transformers gibi
   farklı embedding modelleri kullanılabilir. Her modelin avantajları ve dezavantajları vardır.

3. Vektör Veritabanı: Oluşturulan embedding'ler pgvector gibi bir vektör veritabanında saklanır. Bu, hızlı similarity search
   yapmayı mümkün kılar. IVFFlat veya HNSW gibi indexleme teknikleri performansı artırır.

4. Semantic Search: Kullanıcı sorgusu geldiğinde, sorgu da embedding'e çevrilir ve vektör veritabanında cosine similarity
   kullanılarak en alakalı chunk'lar bulunur.

5. Context Building: Bulunan chunk'lar, AI modeline context olarak verilir. Model bu context'i kullanarak daha doğru ve
   bilgilendirici cevaplar üretir.

Chunking stratejileri RAG sisteminin performansını doğrudan etkiler. Çok büyük chunk'lar gereksiz bilgi içerebilirken,
çok küçük chunk'lar yeterli context sağlamayabilir. Optimal chunk boyutu genellikle 200-300 token arasındadır.

Overlap mekanizması da önemlidir. Chunk'lar arasında %15-20 overlap kullanmak, chunk sınırlarında bilgi kaybını önler.
Token-based chunking, karakter bazlı chunking'e göre daha tutarlı chunk boyutları sağlar çünkü farklı diller ve
karakterler farklı sayıda token'a karşılık gelir.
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
const testText = "İlk cümle burada. İkinci cümle şimdi geliyor. Üçüncü cümle de var. Dördüncü ve son cümle!";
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
