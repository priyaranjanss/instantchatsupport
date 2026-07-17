/**
 * OpenRouter Embeddings Integration
 * Supports various embedding models through OpenRouter API
 */

/**
 * Create embeddings using OpenRouter API
 * @param text - Text to create embedding for
 * @param model - Model to use (default: qwen/qwen3-embedding-8b)
 * @returns Array of numbers representing the embedding vector
 */
export async function createOpenRouterEmbedding(
  text: string,
  model: string = "qwen/qwen3-embedding-8b"
): Promise<number[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const apiUrl = process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1";
  
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set in environment variables");
  }

  if (!text || text.trim().length === 0) {
    throw new Error("Text cannot be empty");
  }

  // Trim text to avoid excessive processing
  const trimmedText = text.substring(0, 8000);

  try {
    const response = await fetch(`${apiUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model,
        input: trimmedText,
        encoding_format: "float",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const embedding = data.data?.[0]?.embedding;

    if (!embedding || !Array.isArray(embedding)) {
      throw new Error("Invalid embedding response from OpenRouter API");
    }

    // Pad to 1536 dimensions to match OpenAI format
    // qwen3-embedding-8b outputs variable dimensions, we normalize to 1536
    const paddedEmbedding = new Array(1536).fill(0);
    for (let i = 0; i < Math.min(embedding.length, 1536); i++) {
      paddedEmbedding[i] = embedding[i];
    }

    console.log(`[OpenRouter] Created embedding: ${embedding.length} → 1536 dimensions`);

    return paddedEmbedding;

  } catch (error: any) {
    console.error("[OpenRouter] Error:", error);
    
    // Provide helpful error message
    if (error.message?.includes("401") || error.message?.includes("403")) {
      throw new Error(
        `OpenRouter authentication failed. Check your OPENROUTER_API_KEY in .env`
      );
    }
    
    if (error.message?.includes("429")) {
      throw new Error(
        `OpenRouter rate limit exceeded. Please wait and try again.`
      );
    }
    
    throw new Error(`Failed to create OpenRouter embedding: ${error.message}`);
  }
}

/**
 * Check if OpenRouter API is available
 */
export async function checkOpenRouterAvailability(): Promise<boolean> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey) {
    console.log("[OpenRouter] API key not configured");
    return false;
  }
  
  try {
    const apiUrl = process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1";
    const response = await fetch(`${apiUrl}/models`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(3000), // 3 second timeout
    });
    
    return response.ok;
  } catch (error) {
    console.log("[OpenRouter] API not available:", error);
    return false;
  }
}

/**
 * Get available embedding models from OpenRouter
 */
export async function getOpenRouterModels(): Promise<string[]> {
  return [
    "qwen/qwen3-embedding-8b",           // Fast and efficient
    "voyage/voyage-3",                   // High quality
    "voyage/voyage-3-lite",              // Balanced
    "text-embedding-3-small",            // OpenAI via OpenRouter
    "text-embedding-3-large",            // OpenAI via OpenRouter
  ];
}


