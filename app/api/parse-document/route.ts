import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { jsonError, routeError } from "@/lib/api-route";
import { requireAuth } from "@/lib/middleware";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createProviderClient, getChatConfig } from "@/lib/ai-config";
import { getTokenCount } from "@/lib/token-utils";
import { cleanExtractedText, chunkKnowledgeDocument } from "@/lib/knowledge-text";
import { parsePdfBuffer } from "@/lib/parse-pdf";

const MAX_BYTES = 10 * 1024 * 1024; // 10MB limit

function parseCsvToText(csvString: string): string {
  const lines = csvString.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) return "";

  const headers = parseCsvLine(lines[0]);
  const records: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && !values[0])) continue;
    const rowPairs = headers.map(
      (header, idx) => `${header || `Col${idx + 1}`}: ${values[idx] || ""}`
    ).join(" | ");
    records.push(`[Row ${i}] ${rowPairs}`);
  }

  return `[Dataset: ${headers.join(", ")}]\nTotal Records: ${records.length}\n\n${records.join("\n")}`;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if ((char === "," || char === "\t") && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, ""));
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^"|"$/g, ""));
  return result;
}

async function extractTextFromImage(buffer: Buffer, mimeType: string, fileName: string): Promise<string> {
  const base64Image = buffer.toString("base64");

  // Attempt 1: Gemini API
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (geminiKey) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey.trim());
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Analyze this image in full detail for training an AI Knowledge Base. Extract all visible text, headings, numbers, tables, infographic bullet points, diagram labels, and fine details. Format clearly as structured text.`;
      
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType || "image/png",
          },
        },
      ]);
      const extractedText = result.response.text();
      if (extractedText && extractedText.trim().length > 10) {
        return `[Image OCR Content - ${fileName}]\n\n${extractedText.trim()}`;
      }
    } catch (err) {
      console.warn("[Parse Document] Gemini vision OCR failed, trying OpenAI fallback:", err);
    }
  }

  // Attempt 2: OpenAI or OpenRouter Vision API
  const chatConfig = getChatConfig();
  if (chatConfig.apiKey) {
    try {
      const client = createProviderClient(chatConfig.provider, chatConfig.apiKey, chatConfig.endpointUrl);
      const response = await client.chat.completions.create({
        model: chatConfig.provider === "openai" ? "gpt-4o-mini" : chatConfig.model,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract all text, numbers, data tables, and key information from this image for AI knowledge training.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType || "image/png"};base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1500,
      });

      const text = response.choices[0]?.message?.content;
      if (text && text.trim().length > 10) {
        return `[Image OCR Content - ${fileName}]\n\n${text.trim()}`;
      }
    } catch (err) {
      console.warn("[Parse Document] Vision API failed:", err);
    }
  }

  // Fallback
  return `[Image Asset: ${fileName}]\nImage File Type: ${mimeType}\nFile Size: ${Math.round(buffer.length / 1024)} KB\nNote: OCR text extraction requires an active GEMINI_API_KEY or OPENAI_API_KEY in site settings.`;
}

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return jsonError("No file provided", 400);
    }

    if (file.size > MAX_BYTES) {
      return jsonError("File size must be less than 10MB", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let text = "";
    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileType === "application/pdf" || fileName.endsWith(".pdf")) {
      try {
        const parsed = await parsePdfBuffer(buffer);
        text = parsed.text;
      } catch (error: any) {
        return jsonError(error?.message || "Could not extract text from this PDF", 400);
      }
    } else if (
      fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      try {
        const result = await mammoth.extractRawText({ buffer });
        text = cleanExtractedText(result.value, "plain");
      } catch (error) {
        console.warn("[Parse Document] DOCX could not be read:", error);
        return jsonError("This DOCX file is damaged or is not a Word document. Open it in Word, save it again, or upload it as PDF or TXT.", 400);
      }
    } else if (
      fileType === "text/csv" ||
      fileType === "application/csv" ||
      fileName.endsWith(".csv") ||
      fileName.endsWith(".tsv")
    ) {
      const csvStr = buffer.toString("utf-8");
      text = cleanExtractedText(parseCsvToText(csvStr), "csv");
    } else if (
      fileType.startsWith("image/") ||
      fileName.endsWith(".png") ||
      fileName.endsWith(".jpg") ||
      fileName.endsWith(".jpeg") ||
      fileName.endsWith(".webp") ||
      fileName.endsWith(".bmp")
    ) {
      const mime = fileType || (fileName.endsWith(".png") ? "image/png" : "image/jpeg");
      text = cleanExtractedText(await extractTextFromImage(buffer, mime, file.name), "plain");
    } else if (
      fileType === "text/plain" ||
      fileType === "text/markdown" ||
      fileType === "application/json" ||
      fileName.endsWith(".txt") ||
      fileName.endsWith(".md") ||
      fileName.endsWith(".json")
    ) {
      text = cleanExtractedText(buffer.toString("utf-8"), "plain");
    } else {
      return jsonError("Unsupported file type. Allowed: PDF, DOCX, CSV, TSV, Images (PNG, JPG, WEBP), TXT, MD, JSON", 400);
    }

    if (!text || text.length === 0) {
      return jsonError("Could not extract text from file", 400);
    }

    const tokenCount = getTokenCount(text);
    const chunks = chunkKnowledgeDocument(text).map((chunk, index) => ({
      index,
      heading: chunk.heading,
      content: chunk.content,
      tokens: getTokenCount(chunk.content),
    }));

    return NextResponse.json({
      text,
      filename: file.name,
      fileType: fileType || "document",
      tokenCount,
      wordCount: text.split(/\s+/).filter(Boolean).length,
      chunks,
    });
  } catch (error) {
    return routeError("Error parsing document:", error, "Failed to parse document");
  }
}

