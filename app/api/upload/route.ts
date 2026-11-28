import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { randomBytes } from "crypto";
import path from "path";
import { handleCors, handleOptions, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { prisma } from "@/lib/prisma";
import { bearerAuth, jsonError } from "@/lib/api-route";
import { rateLimited } from "@/lib/rate-limit";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { secretsMatch } from "@/lib/access-secret";
import { getUploadDir, signUploadUrl } from "@/lib/upload-sign";

export async function OPTIONS(request: NextRequest) {
  // Get chatbotId from query param for preflight
  const chatbotId = request.nextUrl.searchParams.get('chatbotId');
  
  if (chatbotId) {
    return handleOptionsWithChatbot(request, chatbotId);
  }
  
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "upload", 10, 60_000);
    if (limited) return handleCors(limited);

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const chatbotId = formData.get("chatbotId") as string | null;
    const conversationId = formData.get("conversationId") as string | null;
    const uploadType = formData.get("uploadType") as string | null; // "logo" or "chatbot"
    
    if (!file || !(file instanceof File)) {
      const response = jsonError("No file provided", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // True for dashboard/admin (cookie session), false for anonymous widget
    const isSessionRequest = !!getTokenFromRequest(request);

    if (isSessionRequest) {
      const user = await bearerAuth(request);
      if (user instanceof NextResponse) {
        return handleCors(user);
      }

      // If uploadType is "logo", allow admin to upload without chatbotId
      if (uploadType === "logo") {
        // Admin can upload logo without chatbotId
        // No additional checks needed
      } else if (chatbotId) {
        // Chatbot file upload - check chatbot ownership
        const chatbot = await prisma.chatbot.findUnique({
          where: { id: chatbotId },
          select: { userId: true },
        });

        if (!chatbot) {
          const response = jsonError("Chatbot not found", 404);
          return handleCorsWithChatbot(response, request, chatbotId);
        }

        if (chatbot.userId !== user.userId) {
          const response = jsonError("Forbidden", 403);
          return handleCorsWithChatbot(response, request, chatbotId);
        }
      } else {
        // No chatbotId and not logo upload
        const response = jsonError("Chatbot ID is required for file uploads", 400);
        return handleCors(response); // no chatbotId
      }
    } else {
      // Widget request - requires chatbotId, an open conversation, and a matching visitor token
      if (!chatbotId) {
        const response = jsonError("Chatbot ID is required", 400);
        return handleCors(response); // chatbotId yok
      }

      const visitorToken = request.headers.get("x-visitor-token");

      if (!conversationId || !visitorToken) {
        const response = jsonError("Conversation and visitor token are required for file uploads", 403);
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      const conversation = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { chatbotId: true, visitorTokenHash: true, status: true },
      });

      if (
        !conversation ||
        conversation.chatbotId !== chatbotId ||
        !conversation.visitorTokenHash ||
        !secretsMatch(visitorToken, conversation.visitorTokenHash) ||
        conversation.status === "CLOSED" ||
        conversation.status === "RESOLVED"
      ) {
        const response = jsonError("Forbidden", 403);
        return handleCorsWithChatbot(response, request, chatbotId);
      }

      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse; // Security error
      }
    }

    // Vercel's request body limit is about 4.5 MB. Stay under it and say so,
    // instead of letting the platform return a bare 413.
    if (file.size > 4 * 1024 * 1024) {
      const response = jsonError("File must be 4 MB or smaller", 413);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file size (minimum 1 byte)
    if (file.size === 0) {
      const response = jsonError("File cannot be empty", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file name (prevent directory traversal and dangerous names)
    const originalFileName = file.name;
    if (!originalFileName || originalFileName.length > 255) {
      const response = jsonError("Invalid file name", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Sanitize file name
    const sanitizedFileName = originalFileName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/^\.+|\.+$/g, "")
      .substring(0, 100);

    if (!sanitizedFileName) {
      const response = jsonError("Invalid file name", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file extension
    const extension = sanitizedFileName.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "gif", "webp", "pdf", "doc", "docx", "txt"];
    
    if (!extension || !allowedExtensions.includes(extension)) {
      const response = jsonError("File type not allowed", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file type (MIME type)
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];

    // Verify MIME type matches extension
    const mimeExtensionMap: Record<string, string[]> = {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/gif": ["gif"],
      "image/webp": ["webp"],
      "application/pdf": ["pdf"],
      "application/msword": ["doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
      "text/plain": ["txt"],
    };

    const expectedExtensions = mimeExtensionMap[file.type];
    if (!allowedTypes.includes(file.type) || !expectedExtensions?.includes(extension)) {
      const response = jsonError("File type mismatch or not allowed", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Logo/favicon files are referenced by public marketing pages, so they stay
    // under public/uploads/branding; chat attachments go to the private store.
    const isLogoUpload = uploadType === "logo";
    const useBlob = !isLogoUpload && Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    // Serverless hosts have a read-only disk. Without Blob storage a chat attachment cannot be saved,
    // so say so instead of failing with a bare 500 on mkdir.
    if (!isLogoUpload && !useBlob && (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)) {
      console.error("[Upload] BLOB_READ_WRITE_TOKEN is not set; file storage is not configured");
      const response = jsonError("File storage is not configured. Please try again later.", 503);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }
    const uploadsDir = isLogoUpload
      ? path.join(process.cwd(), "public", "uploads", "branding")
      : getUploadDir();
    if (!useBlob && !existsSync(/* turbopackIgnore: true */ uploadsDir)) {
      await mkdir(/* turbopackIgnore: true */ uploadsDir, { recursive: true });
    }

    // Generate secure unique filename (prevent directory traversal and name collisions)
    const timestamp = Date.now();
    const randomString = randomBytes(16).toString("hex");
    
    // Use sanitized extension from validation above
    const safeExtension = extension as string;
    
    // Generate filename without user input to prevent path traversal
    const filename = `${timestamp}-${randomString}.${safeExtension}`;
    const filepath = path.join(/* turbopackIgnore: true */ uploadsDir, filename);

    // Validate filepath is within uploads directory (prevent path traversal)
    const resolvedPath = path.resolve(/* turbopackIgnore: true */ filepath);
    const resolvedDir = path.resolve(/* turbopackIgnore: true */ uploadsDir);
    if (!resolvedPath.startsWith(resolvedDir)) {
      const response = jsonError("Invalid file path", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Additional validation: check file content size matches declared size
    if (buffer.length !== file.size) {
      const response = jsonError("File size mismatch", 400);
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Additional security: For images, validate they are actually images (basic check)
    if (file.type.startsWith("image/") && buffer.length > 0) {
      // Check image magic bytes
      const magicBytes = buffer.toString("hex", 0, 4);
      const imageMagicNumbers: Record<string, string[]> = {
        "image/jpeg": ["ffd8"],
        "image/png": ["8950"], // PNG starts with 89 50 4E 47
        "image/gif": ["4749"], // GIF starts with 47 49 46 38
        "image/webp": ["5249"], // WebP starts with 52 49 46 46
      };
      
      const validMagicNumbers = imageMagicNumbers[file.type];
      if (validMagicNumbers) {
        const isValid = validMagicNumbers.some(magic => 
          magicBytes.toLowerCase().startsWith(magic.toLowerCase())
        );
        if (!isValid && buffer.length > 10) {
          const response = jsonError("File content does not match declared type", 400);
          if (chatbotId) {
            return handleCorsWithChatbot(response, request, chatbotId);
          }
          return handleCors(response);
        }
      }
    }

    let url = isLogoUpload ? `/uploads/branding/${filename}` : `/uploads/${filename}`;
    let signedUrl: string | undefined = isLogoUpload ? undefined : signUploadUrl(filename) || undefined;

    if (useBlob) {
      const { put } = await import("@vercel/blob");
      const blob = await put(`chat/${filename}`, buffer, {
        access: "public",
        token: process.env.BLOB_READ_WRITE_TOKEN,
        contentType: file.type || "application/octet-stream",
      });
      url = blob.url;
      signedUrl = blob.url;
    } else if (!isLogoUpload && process.env.VERCEL) {
      const response = jsonError("File storage is not configured", 503);
      return chatbotId ? handleCorsWithChatbot(response, request, chatbotId) : handleCors(response);
    } else {
      await writeFile(/* turbopackIgnore: true */ filepath, buffer);
    }

    const response = NextResponse.json({
      success: true,
      url,
      ...(signedUrl ? { signedUrl } : {}),
      filename: file.name,
      size: file.size,
      type: file.type,
    });

    if (chatbotId) {
      return handleCorsWithChatbot(response, request, chatbotId);
    }
    return handleCors(response);
  } catch (error) {
    console.error("Upload error:", error);
    const code = (error as NodeJS.ErrnoException)?.code;
    const response = jsonError(
      code === "EROFS" || code === "EPERM" || code === "EACCES" ? "File storage is not configured" : "Failed to upload file",
      code === "EROFS" || code === "EPERM" || code === "EACCES" ? 503 : 500
    );
    // chatbotId not in scope, using handleCors
    return handleCors(response);
  }
}
