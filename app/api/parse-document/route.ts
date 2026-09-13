import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { jsonError, routeError } from "@/lib/api-route";
import { requireAuth } from "@/lib/middleware";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    await requireAuth(req);

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return jsonError("No file provided", 400);
    }

    if (file.size > MAX_BYTES) {
      return jsonError("File size must be less than 5MB", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let text = "";
    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileType === "application/pdf" || fileName.endsWith(".pdf")) {
      const data = await pdf(buffer);
      text = data.text;
    } else if (
      fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (
      fileType === "text/plain" ||
      fileType === "text/markdown" ||
      fileName.endsWith(".txt") ||
      fileName.endsWith(".md")
    ) {
      text = buffer.toString("utf-8");
    } else {
      return jsonError("Unsupported file type. Allowed: PDF, DOCX, TXT, MD", 400);
    }

    text = text.replace(/\n{3,}/g, "\n\n").trim();

    return NextResponse.json({
      text,
      filename: file.name,
    });
  } catch (error) {
    return routeError("Error parsing document:", error, "Failed to parse document");
  }
}
