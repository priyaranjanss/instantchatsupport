import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync, statSync as statSyncSync } from "fs";
import path from "path";
import { handleCors, handleOptions, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Rate limiting storage (in-memory, production'da Redis kullanılmalı)
const uploadAttempts = new Map<string, { count: number; resetTime: number }>();

// Clean up old rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of uploadAttempts.entries()) {
    if (now > value.resetTime) {
      uploadAttempts.delete(key);
    }
  }
}, 60000); // Clean up every minute

function getRateLimitKey(request: NextRequest): string {
  // Use IP address for rate limiting
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0] : request.headers.get("x-real-ip") || "unknown";
  return ip;
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const limit = uploadAttempts.get(key);

  if (!limit || now > limit.resetTime) {
    // Reset: 10 uploads per minute
    uploadAttempts.set(key, { count: 1, resetTime: now + 60000 });
    return true;
  }

  if (limit.count >= 10) {
    return false; // Rate limit exceeded
  }

  limit.count++;
  return true;
}

export async function OPTIONS(request: NextRequest) {
  // Preflight için chatbotId'yi query param'dan çek
  const chatbotId = request.nextUrl.searchParams.get('chatbotId');
  
  if (chatbotId) {
    return handleOptionsWithChatbot(request, chatbotId);
  }
  
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitKey = getRateLimitKey(request);
    if (!checkRateLimit(rateLimitKey)) {
      const response = NextResponse.json(
        { error: "Too many upload requests. Please try again later." },
        { status: 429 }
      );
      return handleCors(response); // Rate limit - chatbotId yok
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const chatbotId = formData.get("chatbotId") as string | null;
    const uploadType = formData.get("uploadType") as string | null; // "logo" or "chatbot"
    
    if (!file || !(file instanceof File)) {
      const response = NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Check if this is an admin request (has token) or widget request
    const token = request.headers.get("authorization")?.split(" ")[1];
    
    if (token) {
      // Admin/dashboard isteği - token kontrolü
      const user = await verifyToken(token);
      if (!user) {
        const response = NextResponse.json(
          { error: "Invalid token" },
          { status: 401 }
        );
        return handleCors(response);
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
          const response = NextResponse.json(
            { error: "Chatbot not found" },
            { status: 404 }
          );
          return handleCorsWithChatbot(response, request, chatbotId);
        }

        if (chatbot.userId !== user.userId) {
          const response = NextResponse.json(
            { error: "Forbidden" },
            { status: 403 }
          );
          return handleCorsWithChatbot(response, request, chatbotId);
        }
      } else {
        // No chatbotId and not logo upload
        const response = NextResponse.json(
          { error: "Chatbot ID is required for file uploads" },
          { status: 400 }
        );
        return handleCors(response); // chatbotId yok
      }
    } else {
      // Widget isteği - widget güvenlik kontrolü (chatbotId zorunlu)
      if (!chatbotId) {
        const response = NextResponse.json(
          { error: "Chatbot ID is required" },
          { status: 400 }
        );
        return handleCors(response); // chatbotId yok
      }

      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse; // Güvenlik hatası
      }
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      const response = NextResponse.json(
        { error: "File size must be less than 5MB" },
        { status: 400 }
      );
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file size (minimum 1 byte)
    if (file.size === 0) {
      const response = NextResponse.json(
        { error: "File cannot be empty" },
        { status: 400 }
      );
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file name (prevent directory traversal and dangerous names)
    const originalFileName = file.name;
    if (!originalFileName || originalFileName.length > 255) {
      const response = NextResponse.json(
        { error: "Invalid file name" },
        { status: 400 }
      );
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
      const response = NextResponse.json(
        { error: "Invalid file name" },
        { status: 400 }
      );
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Validate file extension
    const extension = sanitizedFileName.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "gif", "webp", "pdf", "doc", "docx", "txt"];
    
    if (!extension || !allowedExtensions.includes(extension)) {
      const response = NextResponse.json(
        { error: "File type not allowed" },
        { status: 400 }
      );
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
      const response = NextResponse.json(
        { error: "File type mismatch or not allowed" },
        { status: 400 }
      );
      if (chatbotId) {
        return handleCorsWithChatbot(response, request, chatbotId);
      }
      return handleCors(response);
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Generate secure unique filename (prevent directory traversal and name collisions)
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    // Use sanitized extension from validation above
    const safeExtension = extension as string;
    
    // Generate filename without user input to prevent path traversal
    const filename = `${timestamp}-${randomString}.${safeExtension}`;
    const filepath = path.join(uploadsDir, filename);

    // Validate filepath is within uploads directory (prevent path traversal)
    const resolvedPath = path.resolve(filepath);
    const resolvedDir = path.resolve(uploadsDir);
    if (!resolvedPath.startsWith(resolvedDir)) {
      const response = NextResponse.json(
        { error: "Invalid file path" },
        { status: 400 }
      );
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
      const response = NextResponse.json(
        { error: "File size mismatch" },
        { status: 400 }
      );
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
          const response = NextResponse.json(
            { error: "File content does not match declared type" },
            { status: 400 }
          );
          if (chatbotId) {
            return handleCorsWithChatbot(response, request, chatbotId);
          }
          return handleCors(response);
        }
      }
    }

    // Check available disk space (optional, but good practice)
    try {
      const stats = statSyncSync(uploadsDir);
      // You can add disk space check here if needed
    } catch (error) {
      // Directory might not exist yet, that's okay
    }

    await writeFile(filepath, buffer);

    // Return public URL
    const fileUrl = `/uploads/${filename}`;

    const response = NextResponse.json({
      success: true,
      url: fileUrl,
      filename: file.name,
      size: file.size,
      type: file.type,
    });

    if (chatbotId) {
      return handleCorsWithChatbot(response, request, chatbotId);
    }
    return handleCors(response);
  } catch (error: any) {
    console.error("Upload error:", error);
    const response = NextResponse.json(
      { error: error.message || "Failed to upload file" },
      { status: 500 }
    );
    // chatbotId'yi scope dışında kullanamayız, bu yüzden handleCors kullanıyoruz
    return handleCors(response);
  }
}




