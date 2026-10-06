import path from "path";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function isSafeUploadName(name: string) {
  return /^[0-9]+-[a-z0-9]+\.pdf$/i.test(name);
}

/**
 * Only local uploaded PDFs under public/uploads are allowed.
 * Remote URLs and path traversal are rejected.
 */
export function resolveSafePdfPath(pdfUrl: string): string {
  if (!pdfUrl || typeof pdfUrl !== "string") {
    throw new Error("PDF path is required");
  }

  const trimmed = pdfUrl.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes("\\") || trimmed.includes("..")) {
    throw new Error("Only uploaded PDF files from this app are allowed");
  }

  const relative = trimmed.replace(/^\/+/, "");
  if (!relative.startsWith("uploads/")) {
    throw new Error("Only uploaded PDF files from this app are allowed");
  }

  const filename = path.posix.basename(relative);
  if (!isSafeUploadName(filename)) {
    throw new Error("Invalid PDF file name");
  }

  const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep)) {
    throw new Error("Invalid PDF file path");
  }

  return resolved;
}

export { MAX_PDF_BYTES };
