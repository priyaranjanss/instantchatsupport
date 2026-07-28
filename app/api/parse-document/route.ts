
import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return jsonError("No file provided", 400);
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        let text = "";
        const fileType = file.type;
        const fileName = file.name.toLowerCase();

        console.log(`[Parse Document] Processing file: ${fileName}, type: ${fileType}`);

        if (fileType === "application/pdf" || fileName.endsWith(".pdf")) {
            const data = await pdf(buffer);
            text = data.text;
        } else if (
            fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
            fileName.endsWith(".docx")
        ) {
            const result = await mammoth.extractRawText({ buffer });
            text = result.value;
            if (result.messages && result.messages.length > 0) {
                console.log("Mammoth messages:", result.messages);
            }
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

        // Clean up text (optional - remove excessive newlines)
        text = text.replace(/\n{3,}/g, "\n\n").trim();

        return NextResponse.json({
            text: text,
            filename: file.name
        });
    } catch (error) {
        return routeError("Error parsing document:", error, "Failed to parse document");
    }
}
