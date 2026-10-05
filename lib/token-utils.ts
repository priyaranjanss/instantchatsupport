/**
 * Token utilities - Lightweight module for token operations
 * This module doesn't require API keys
 */

import { encode, decode } from "gpt-tokenizer";

/**
 * Count tokens in text using GPT tokenizer
 */
export function getTokenCount(text: string): number {
    if (!text || text.trim().length === 0) {
        return 0;
    }

    try {
        const tokens = encode(text);
        return tokens.length;
    } catch (error) {
        console.error("[Tokenizer] Error counting tokens:", error);
        return Math.ceil(text.length / 4);
    }
}

/**
 * Trim text to token limit
 */
export function trimToTokenLimit(text: string, maxTokens: number = 8000): string {
    if (!text || text.trim().length === 0) {
        return "";
    }

    try {
        const tokens = encode(text);

        if (tokens.length <= maxTokens) {
            return text;
        }

        const trimmedTokens = tokens.slice(0, maxTokens);
        const trimmedText = decode(trimmedTokens);

        console.log(`[Tokenizer] Trimmed text from ${tokens.length} to ${maxTokens} tokens`);
        return trimmedText;
    } catch (error) {
        console.error("[Tokenizer] Error trimming text:", error);
        return text.substring(0, maxTokens * 4);
    }
}

/**
 * Split large text into chunks based on tokens
 */
export function chunkTextByTokens(
    text: string,
    maxTokensPerChunk: number = 250,
    overlapTokens: number = 50,
    preserveSentences: boolean = true
): string[] {
    if (!text || text.trim().length === 0) {
        return [];
    }

    try {
        const tokens = encode(text);

        if (tokens.length <= maxTokensPerChunk) {
            return [text.trim()];
        }

        const chunks: string[] = [];

        if (preserveSentences) {
            const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

            let currentTokens: number[] = [];
            let overlapBuffer: number[] = [];

            for (const sentence of sentences) {
                const sentenceTokens = encode(sentence.trim());

                if (sentenceTokens.length > maxTokensPerChunk) {
                    if (currentTokens.length > 0) {
                        chunks.push(decode(currentTokens).trim());
                        overlapBuffer = overlapTokens > 0
                            ? currentTokens.slice(-overlapTokens)
                            : [];
                        currentTokens = [];
                    }

                    let position = 0;
                    const step = Math.max(1, maxTokensPerChunk - overlapTokens);
                    while (position < sentenceTokens.length) {
                        const slice = sentenceTokens.slice(position, position + maxTokensPerChunk);
                        chunks.push(decode(slice).trim());
                        position += step;
                    }
                    continue;
                }

                if (currentTokens.length + sentenceTokens.length > maxTokensPerChunk) {
                    if (currentTokens.length > 0) {
                        chunks.push(decode(currentTokens).trim());

                        if (overlapTokens > 0 && currentTokens.length > overlapTokens) {
                            overlapBuffer = currentTokens.slice(-overlapTokens);
                        } else {
                            overlapBuffer = [];
                        }
                    }

                    currentTokens = [...overlapBuffer, ...sentenceTokens];
                } else {
                    currentTokens = [...currentTokens, ...sentenceTokens];
                }
            }

            if (currentTokens.length > 0) {
                chunks.push(decode(currentTokens).trim());
            }
        } else {
            let position = 0;

            while (position < tokens.length) {
                const chunkEnd = Math.min(position + maxTokensPerChunk, tokens.length);
                const chunkTokens = tokens.slice(position, chunkEnd);
                const chunkText = decode(chunkTokens).trim();

                if (chunkText.length > 0) {
                    chunks.push(chunkText);
                }

                position += maxTokensPerChunk - overlapTokens;
            }
        }

        console.log(`[Tokenizer] Split text into ${chunks.length} chunks (${maxTokensPerChunk} tokens/chunk, ${overlapTokens} overlap)`);

        return chunks;
    } catch (error) {
        console.error("[Tokenizer] Error chunking by tokens:", error);
        // Fallback to simple character-based chunking
        const charPerToken = 4;
        const maxChars = maxTokensPerChunk * charPerToken;
        const overlapChars = overlapTokens * charPerToken;

        const chunks: string[] = [];
        let position = 0;

        while (position < text.length) {
            const chunkEnd = Math.min(position + maxChars, text.length);
            const chunk = text.substring(position, chunkEnd).trim();

            if (chunk.length > 0) {
                chunks.push(chunk);
            }

            position += maxChars - overlapChars;
        }

        return chunks;
    }
}

/**
 * Character-based chunking (fallback method)
 */
export function chunkText(
    text: string,
    maxChunkSize: number = 1000,
    overlap: number = 100
): string[] {
    if (!text || text.trim().length === 0) {
        return [];
    }

    if (text.length <= maxChunkSize) {
        return [text.trim()];
    }

    const chunks: string[] = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

    let currentChunk = "";

    for (let i = 0; i < sentences.length; i++) {
        const sentence = sentences[i].trim();

        if ((currentChunk + " " + sentence).length > maxChunkSize) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
            }

            if (overlap > 0 && currentChunk.length > overlap) {
                const overlapText = currentChunk.substring(currentChunk.length - overlap);
                currentChunk = overlapText + " " + sentence;
            } else {
                currentChunk = sentence;
            }
        } else {
            currentChunk += (currentChunk ? " " : "") + sentence;
        }
    }

    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }

    return chunks;
}
