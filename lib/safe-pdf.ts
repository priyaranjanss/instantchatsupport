import path from "path";
import { extractUploadFile, getUploadDir } from "@/lib/upload-sign";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function isSafeUploadName(name: string) {
  return /^[0-9]+-[a-z0-9]+\.pdf$/i.test(name);
}

/**
 * Only locally uploaded PDFs inside the private upload store are allowed.
 * Accepts /uploads/<file>, /api/uploads/<file>?sig=... and absolute URLs that
 * point back at this app; the reference is reduced to a bare generated
 * filename, so remote paths can never make us read anything external.
 */
export function resolveSafePdfPath(pdfUrl: string): string {
  if (!pdfUrl || typeof pdfUrl !== "string") {
    throw new Error("PDF path is required");
  }

  const trimmed = pdfUrl.trim();
  if (!trimmed.includes("/uploads/") || trimmed.includes("\\")) {
    throw new Error("Only uploaded PDF files from this app are allowed");
  }

  const filename = extractUploadFile(trimmed);
  if (!filename || !isSafeUploadName(filename)) {
    throw new Error("Invalid PDF file name");
  }

  const uploadsDir = getUploadDir();
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep)) {
    throw new Error("Invalid PDF file path");
  }

  return resolved;
}

export { MAX_PDF_BYTES };
