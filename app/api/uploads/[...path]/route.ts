import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { bearerAuth } from "@/lib/api-route";
import { isSuperAdmin } from "@/lib/roles";
import { getUploadDir, verifyUploadSig } from "@/lib/upload-sign";
import { hashAccessSecret } from "@/lib/access-secret";

const FILE_SEG = /^[A-Za-z0-9._-]+$/;

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain; charset=utf-8",
};

// Files are always stored flat as "<timestamp>-<hex>.<ext>"; a signed URL only
// ever needs to resolve back to the single unguessable filename.
function resolveFileParam(segments: string[]): string | null {
  if (segments.length !== 1) return null;
  const file = segments[0];
  if (!FILE_SEG.test(file) || file.includes("..")) return null;
  return file;
}

async function sessionOwnsFile(userId: string, role: string, canonicalRef: string): Promise<boolean> {
  if (isSuperAdmin(role)) return true;

  const message = await prisma.message.findFirst({
    where: { fileUrl: canonicalRef },
    select: { conversation: { select: { chatbot: { select: { userId: true } } } } },
  });
  if (message?.conversation?.chatbot?.userId === userId) return true;

  const ticketMessage = await prisma.ticketMessage.findFirst({
    where: { fileUrl: canonicalRef },
    select: { userId: true },
  });
  if (ticketMessage?.userId === userId) return true;

  return false;
}

async function visitorOwnsFile(visitorToken: string, canonicalRef: string): Promise<boolean> {
  const conversation = await prisma.conversation.findFirst({
    where: { visitorTokenHash: hashAccessSecret(visitorToken) },
    select: { id: true },
  });
  if (!conversation) return false;

  const message = await prisma.message.findFirst({
    where: { conversationId: conversation.id, fileUrl: canonicalRef },
    select: { id: true },
  });
  return !!message;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await params;
    const file = resolveFileParam(segments ?? []);
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const canonicalRef = `/uploads/${file}`;

    const exp = request.nextUrl.searchParams.get("exp");
    const sig = request.nextUrl.searchParams.get("sig");
    let authorized = !!exp && !!sig && verifyUploadSig(file, exp, sig);

    if (!authorized) {
      const visitorToken = request.headers.get("x-visitor-token");
      if (visitorToken) {
        authorized = await visitorOwnsFile(visitorToken, canonicalRef);
      }
    }

    if (!authorized) {
      const user = await bearerAuth(request);
      if (!(user instanceof NextResponse)) {
        authorized = await sessionOwnsFile(user.userId, user.role, canonicalRef);
      }
    }

    if (!authorized) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const filepath = path.join(/* turbopackIgnore: true */ getUploadDir(), file);
    const resolved = path.resolve(/* turbopackIgnore: true */ filepath);
    const dir = path.resolve(/* turbopackIgnore: true */ getUploadDir());
    if (!resolved.startsWith(dir + path.sep)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    let data: Buffer;
    try {
      data = await readFile(/* turbopackIgnore: true */ resolved);
    } catch {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = file.split(".").pop()?.toLowerCase() || "";
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(data.length),
        "Cache-Control": "private, max-age=60",
        "Content-Disposition": `inline; filename="${file}"`,
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("Upload fetch error:", error);
    return NextResponse.json({ error: "Failed to load file" }, { status: 500 });
  }
}

export function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Visitor-Token",
      "Access-Control-Max-Age": "86400",
    },
  });
}
