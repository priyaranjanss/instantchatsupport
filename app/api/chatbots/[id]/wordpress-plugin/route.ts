import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { readFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { createWriteStream } from "fs";
import yazl from "yazl";

// Get WordPress plugin ZIP
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = requireAuth(request);

    // Check chatbot ownership
    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found or you don't have access to it" },
        { status: 403 }
      );
    }

    // Get app base URL from settings
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { appBaseUrl: true },
    });

    const appBaseUrl = settings?.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || 'https://your-app.com';

    // Plugin directory path
    const pluginDir = join(process.cwd(), "wordpress-plugin", "chatflow-widget");

    if (!existsSync(pluginDir)) {
      return NextResponse.json(
        { error: "Plugin files not found" },
        { status: 404 }
      );
    }

    // Create a temporary ZIP file
    const tempZipPath = join(process.cwd(), "tmp", `chatflow-widget-${id}.zip`);
    const tempDir = join(process.cwd(), "tmp");

    // Ensure tmp directory exists
    try {
      mkdirSync(tempDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Create ZIP file
    const output = createWriteStream(tempZipPath);
    const zipfile = new yazl.ZipFile();

    zipfile.outputStream.pipe(output);

    // Read plugin files and add to ZIP
    const pluginFiles = [
      "chatflow-widget.php",
      "readme.txt",
      "README.md",
    ];

    for (const file of pluginFiles) {
      const filePath = join(pluginDir, file);
      if (existsSync(filePath)) {
        const fileContent = readFileSync(filePath, "utf-8");

        // Replace chatbot ID and API URL placeholders in PHP file
        if (file === "chatflow-widget.php") {
          let modifiedContent = fileContent;
          // Replace the activation hook to set chatbot ID automatically
          modifiedContent = modifiedContent.replace(
            /add_option\('chatflow_chatbot_id', ''\);/g,
            `add_option('chatflow_chatbot_id', '${id}');`
          );
          // Replace API URL with app base URL
          modifiedContent = modifiedContent.replace(
            /add_option\('chatflow_api_url', 'https:\/\/your-app\.com'\);/g,
            `add_option('chatflow_api_url', '${appBaseUrl}');`
          );
          modifiedContent = modifiedContent.replace(
            /'https:\/\/your-app\.com'/g,
            `'${appBaseUrl}'`
          );
          zipfile.addBuffer(Buffer.from(modifiedContent), `chatflow-widget/${file}`);
        } else {
          zipfile.addBuffer(Buffer.from(fileContent), `chatflow-widget/${file}`);
        }
      }
    }

    zipfile.end();

    // Wait for file to be written
    await new Promise<void>((resolve) => {
      output.on("close", () => resolve());
    });

    // Read ZIP file
    const zipBuffer = readFileSync(tempZipPath);

    // Clean up temp file
    const { unlink } = await import("fs/promises");
    await unlink(tempZipPath).catch(() => { });

    // Return ZIP file
    return new NextResponse(zipBuffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="chatflow-widget-${id}.zip"`,
        "Content-Length": zipBuffer.length.toString(),
      },
    });
  } catch (error: any) {
    console.error("WordPress plugin download error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate plugin" },
      { status: 500 }
    );
  }
}

