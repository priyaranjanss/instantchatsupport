import { NextRequest, NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/email";
import { requireSuperAdmin } from "@/lib/middleware";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    // Disable open email-sending endpoint outside development
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Test email endpoint is disabled in production" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        {
          error:
            "Email parameter is required. Use: /api/test-email?email=test@example.com",
        },
        { status: 400 }
      );
    }

    const testToken = "test-token-12345";
    await sendVerificationEmail(email, "Test User", testToken);

    return NextResponse.json({
      success: true,
      message: "Test email sent! Check your inbox and console logs.",
      email,
    });
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error?.message === "Forbidden") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Test email error:", error);
    return NextResponse.json(
      {
        error: "Failed to send test email",
        details: error.message,
        hint: "Make sure SMTP settings are configured in your .env file.",
      },
      { status: 500 }
    );
  }
}
