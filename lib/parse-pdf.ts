import { cleanExtractedText } from "@/lib/knowledge-text";

export type ParsedPdf = {
  text: string;
  pageCount: number;
};

function toUint8Array(buffer: Buffer): Uint8Array {
  return Uint8Array.from(buffer);
}

async function extractWithPdfParse(buffer: Buffer): Promise<ParsedPdf> {
  const pdf = (await import("pdf-parse")).default;
  const data = await pdf(Buffer.from(buffer));
  return {
    text: data.text || "",
    pageCount: data.numpages || 1,
  };
}

async function extractWithPdfJs(buffer: Buffer): Promise<ParsedPdf> {
  if (typeof (globalThis as any).DOMMatrix === "undefined") {
    (globalThis as any).DOMMatrix = class DOMMatrix {};
  }

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: toUint8Array(buffer),
    disableAutoFetch: true,
    disableStream: true,
    isEvalSupported: false,
    useSystemFonts: true,
    stopAtErrors: false,
    verbosity: 0,
  });
  const doc = await loadingTask.promise;
  const pages: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = reconstructPdfPage(content.items);
      if (text.trim()) pages.push(text.trim());
    } catch (error: any) {
      console.warn(`[PDF] Skipped page ${i}:`, error?.message || error);
    }
  }

  return {
    text: pages.join("\n\n"),
    pageCount: doc.numPages,
  };
}

type PdfTextItem = {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  hasEOL?: boolean;
};

function reconstructPdfPage(items: unknown[]): string {
  const tokens = items
    .map((raw) => {
      const item = raw as PdfTextItem;
      if (!item?.str) return null;
      const transform = item.transform || [1, 0, 0, 1, 0, 0];
      return {
        str: item.str,
        x: transform[4] || 0,
        y: transform[5] || 0,
        width: item.width || 0,
        height: item.height || Math.abs(transform[3] || 10),
        hasEOL: Boolean(item.hasEOL),
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  tokens.sort((a, b) => {
    const dy = b.y - a.y;
    if (Math.abs(dy) > 2) return dy;
    return a.x - b.x;
  });

  const lines: Array<{ y: number; height: number; parts: typeof tokens }> = [];
  for (const token of tokens) {
    const current = lines[lines.length - 1];
    const sameLine =
      current && Math.abs(current.y - token.y) <= Math.max(2.5, current.height * 0.4);
    if (sameLine) {
      current.parts.push(token);
    } else {
      lines.push({ y: token.y, height: token.height, parts: [token] });
    }
  }

  const output: string[] = [];
  let previousY: number | null = null;
  let previousHeight = 12;

  for (const line of lines) {
    line.parts.sort((a, b) => a.x - b.x);
    let text = "";
    let previousEnd = -1;
    for (const part of line.parts) {
        const gap = previousEnd >= 0 ? part.x - previousEnd : 0;
        if (text && gap > 1.2 && !text.endsWith(" ") && !part.str.startsWith(" ")) {
          text += " ";
        }
      text += part.str;
      previousEnd = part.x + (part.width || part.str.length * 4);
    }

    text = text.replace(/[ \t]{2,}/g, " ").replace(/\s+\n/g, "\n").trim();
    if (!text) continue;

    if (previousY != null && previousY - line.y > previousHeight * 1.55) {
      output.push("");
    }
    output.push(text);
    previousY = line.y;
    previousHeight = line.height;
  }

  return output.join("\n");
}

function salvagePdfText(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks: string[] = [];

  for (const match of raw.matchAll(/\((?:\\.|[^\\)]){3,}\)\s*Tj/g)) {
    const inner = match[0].slice(1, match[0].lastIndexOf(")"));
    const decoded = inner
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\")
      .replace(/\\(\d{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
    if (/[A-Za-z]{3,}/.test(decoded)) chunks.push(decoded);
  }

  if (chunks.join(" ").length > 80) {
    return chunks.join(" ");
  }

  const ascii = raw.match(/[\x20-\x7E]{8,}/g) || [];
  const junk =
    /^(?:%PDF|xref|trailer|startxref|\/[A-Za-z]|obj|endobj|stream|endstream|null|true|false)/;
  return ascii
    .filter(
      (value) =>
        /[a-zA-Z]{4,}/.test(value) &&
        !junk.test(value) &&
        !value.includes("<<") &&
        !value.startsWith("/")
    )
    .join(" ");
}

export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedPdf> {
  if (!buffer?.length) {
    throw new Error("PDF file is empty");
  }

  const attempts = [
    { name: "pdfjs", run: () => extractWithPdfJs(buffer) },
    { name: "pdf-parse", run: () => extractWithPdfParse(buffer) },
  ] as const;

  let lastError: unknown;

  for (const attempt of attempts) {
    try {
      const result = await attempt.run();
      const text = cleanExtractedText(result.text, "pdf").trim();
      if (text.length > 20) {
        console.log(`[PDF] Extracted ${text.length} chars via ${attempt.name} (${result.pageCount} pages)`);
        return { text, pageCount: result.pageCount };
      }
      console.warn(`[PDF] ${attempt.name} returned too little text`);
    } catch (error: any) {
      lastError = error;
      console.warn(`[PDF] ${attempt.name} failed:`, error?.message || error);
    }
  }

  const salvaged = cleanExtractedText(salvagePdfText(buffer), "pdf").trim();
  if (salvaged.length > 40) {
    console.warn("[PDF] Using salvaged binary text extraction");
    return { text: salvaged, pageCount: 1 };
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError || "");
  if (/xref|encrypt|password/i.test(message)) {
    throw new Error(
      "This PDF could not be read (it may be damaged, password-protected, or image-only). Export it again as PDF, or upload a DOCX/TXT instead."
    );
  }

  throw new Error(
    "Could not extract text from this PDF. If it is scanned, upload it as an image for OCR, or convert it to DOCX/TXT."
  );
}
