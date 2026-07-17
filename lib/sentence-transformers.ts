/**
 * Sentence Transformers Integration
 * Uses a Python API endpoint for local/self-hosted embeddings
 * 
 * Setup:
 * 1. Install sentence-transformers: pip install sentence-transformers flask
 * 2. Run the embedding server (see scripts/sentence-transformers-server.py)
 * 3. Set SENTENCE_TRANSFORMERS_URL in .env
 */

/**
 * Create embeddings using Sentence Transformers API
 * @param text - Text to create embedding for
 * @param model - Model name (default: all-MiniLM-L6-v2)
 * @returns Array of numbers representing the embedding vector (384 dimensions by default)
 */
export async function createSentenceTransformersEmbedding(
  text: string,
  model: string = "all-MiniLM-L6-v2"
): Promise<number[]> {
  const apiUrl = process.env.SENTENCE_TRANSFORMERS_URL || "http://localhost:5001";
  
  if (!text || text.trim().length === 0) {
    throw new Error("Text cannot be empty");
  }

  // Trim text to avoid excessive processing
  const trimmedText = text.substring(0, 8000);

  try {
    const response = await fetch(`${apiUrl}/embed`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: trimmedText,
        model: model,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Sentence Transformers API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const embedding = data.embedding;

    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("Invalid embedding response from Sentence Transformers API");
    }

    // Pad to 1536 dimensions to match OpenAI/Gemini format
    // Most Sentence Transformers models output 384 or 768 dimensions
    const paddedEmbedding = new Array(1536).fill(0);
    for (let i = 0; i < Math.min(embedding.length, 1536); i++) {
      paddedEmbedding[i] = embedding[i];
    }

    console.log(`[Sentence Transformers] Created embedding: ${embedding.length} → 1536 dimensions`);

    return paddedEmbedding;

  } catch (error: any) {
    console.error("[Sentence Transformers] Error:", error);
    
    // Provide helpful error message if server is not running
    if (error.code === "ECONNREFUSED" || error.message?.includes("ECONNREFUSED")) {
      throw new Error(
        `Sentence Transformers server is not running at ${apiUrl}. ` +
        `Start it with: python scripts/sentence-transformers-server.py ` +
        `Or change EMBEDDING_MODEL in .env to 'openai' or 'gemini'`
      );
    }
    
    throw new Error(`Failed to create Sentence Transformers embedding: ${error.message}`);
  }
}

/**
 * Check if Sentence Transformers API is available
 */
export async function checkSentenceTransformersAvailability(): Promise<boolean> {
  const apiUrl = process.env.SENTENCE_TRANSFORMERS_URL || "http://localhost:5001";
  
  try {
    const response = await fetch(`${apiUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(3000), // 3 second timeout
    });
    
    return response.ok;
  } catch (error) {
    console.log("[Sentence Transformers] API not available:", error);
    return false;
  }
}

/**
 * Get available models from Sentence Transformers API
 */
export async function getSentenceTransformersModels(): Promise<string[]> {
  const apiUrl = process.env.SENTENCE_TRANSFORMERS_URL || "http://localhost:5001";
  
  try {
    const response = await fetch(`${apiUrl}/models`, {
      method: "GET",
    });

    if (!response.ok) {
      return ["all-MiniLM-L6-v2"]; // Default model
    }

    const data = await response.json();
    return data.models || ["all-MiniLM-L6-v2"];

  } catch (error) {
    console.error("[Sentence Transformers] Failed to get models:", error);
    return ["all-MiniLM-L6-v2"];
  }
}

