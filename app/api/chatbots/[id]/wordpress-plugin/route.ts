import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { getAppUrl } from "@/lib/app-url";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import yazl from "yazl";

// Get WordPress plugin ZIP
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);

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

    if (!chatbot) return jsonError("Chatbot not found or you don't have access to it", 403);

    const appBaseUrl = getAppUrl();

    // Plugin directory path
    const pluginDir = join(process.cwd(), "wordpress-plugin", "ics-widget");

    if (!existsSync(pluginDir)) return jsonError("Plugin files not found", 404);

    // Build the ZIP in memory: the serverless disk is read-only, so no temp file can be written.
    const zipfile = new yazl.ZipFile();
    const zipChunks: Buffer[] = [];
    const zipDone = new Promise<Buffer>((resolve, reject) => {
      zipfile.outputStream.on("data", (chunk: Buffer) => zipChunks.push(chunk));
      zipfile.outputStream.on("error", reject);
      zipfile.outputStream.on("end", () => resolve(Buffer.concat(zipChunks)));
    });

    // Read plugin files and add to ZIP
    const pluginFiles = [
      "ics-widget.php",
      "readme.txt",
      "README.md",
    ];

    for (const file of pluginFiles) {
      const filePath = join(pluginDir, file);
      if (existsSync(filePath)) {
        const fileContent = readFileSync(filePath, "utf-8");

        // Replace chatbot ID and API URL placeholders in PHP file
        if (file === "ics-widget.php") {
          let modifiedContent = fileContent;
          // Replace the activation hook to set chatbot ID automatically
          modifiedContent = modifiedContent.replace(
            /add_option\('ICS_chatbot_id', ''\);/g,
            `add_option('ICS_chatbot_id', '${id}');`
          );
          // Replace API URL with app base URL
          modifiedContent = modifiedContent.replace(
            /add_option\('ICS_api_url', 'https:\/\/your-app\.com'\);/g,
            `add_option('ICS_api_url', '${appBaseUrl}');`
          );
          modifiedContent = modifiedContent.replace(
            /'https:\/\/your-app\.com'/g,
            `'${appBaseUrl}'`
          );
          zipfile.addBuffer(Buffer.from(modifiedContent), `ics-widget/${file}`);
        } else {
          zipfile.addBuffer(Buffer.from(fileContent), `ics-widget/${file}`);
        }
      }
    }

    zipfile.end();

    const zipBuffer = await zipDone;

    // Return ZIP file
    return new NextResponse(new Uint8Array(zipBuffer), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="ics-widget-${id}.zip"`,
        "Content-Length": zipBuffer.length.toString(),
      },
    });
  } catch (error) {
    return routeError("WordPress plugin download error:", error, "Failed to generate plugin");
  }
}
