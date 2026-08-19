"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Bot, Palette } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";

export default function CustomizationPage() {
  const router = useRouter();
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChatbots();
  }, []);

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setChatbots(data);
      }
    } catch (error) {
      console.error("Error fetching chatbots:", error);
    } finally {
      setLoading(false);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "—";
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const themeLabel = (chatbot: any) => {
    const style = chatbot.appearanceSettings?.buttonStyle;
    if (style === "gradient") return "Gradient";
    if (style === "solid") return "Solid";
    return "Outline";
  };

  const positionLabel = (chatbot: any) => {
    const position =
      chatbot.appearanceSettings?.position ||
      chatbot.position ||
      "bottom-right";
    return String(position).replace(/-/g, " ");
  };

  const primaryColor = (chatbot: any) =>
    chatbot.appearanceSettings?.primaryColor ||
    chatbot.primaryColor ||
    DEFAULT_CHATBOT_PRIMARY_COLOR;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Widget Customization"
        description="Customize the appearance and style of your chatbot widgets"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold tracking-tight">
                Widgets ({chatbots.length})
              </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="space-y-3 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground">Loading...</p>
              </div>
            </div>
          ) : chatbots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Bot className="mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="mb-2 text-sm font-semibold">No Chatbots Yet</h3>
              <p className="mb-4 max-w-md text-center text-sm text-muted-foreground">
                Create your first chatbot to start customizing its appearance
              </p>
              <Button
                onClick={() => router.push("/dashboard/chatbots")}
                className="bg-primary hover:opacity-90"
              >
                <Bot className="mr-2 h-4 w-4" />
                Create Chatbot
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-7 border-b">
                  {[
                    "Icon",
                    "Name",
                    "Website",
                    "Theme",
                    "Position",
                    "Color",
                    "Actions",
                  ].map((label) => (
                    <div
                      key={label}
                      className="min-w-0 p-3 text-left text-sm font-semibold text-muted-foreground"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                {chatbots.map((chatbot) => (
                  <div
                    key={chatbot.id}
                    className="grid grid-cols-7 items-center border-b transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 p-3">
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                        style={{
                          backgroundColor: primaryColor(chatbot),
                        }}
                      >
                        <Palette className="h-4 w-4" />
                      </div>
                    </div>
                    <div className="min-w-0 p-3">
                      <p className="truncate text-sm font-semibold">
                        {chatbot.name}
                      </p>
                    </div>
                    <div className="min-w-0 p-3">
                      <span className="block truncate text-sm text-muted-foreground">
                        {websiteHost(chatbot.websiteUrl)}
                      </span>
                    </div>
                    <div className="min-w-0 p-3">
                      <span className="text-sm font-semibold">
                        {themeLabel(chatbot)}
                      </span>
                    </div>
                    <div className="min-w-0 p-3">
                      <span className="text-sm capitalize text-muted-foreground">
                        {positionLabel(chatbot)}
                      </span>
                    </div>
                    <div className="min-w-0 p-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-5 w-5 shrink-0 rounded-md border border-black/10"
                          style={{
                            backgroundColor: primaryColor(chatbot),
                          }}
                        />
                        <span className="truncate font-mono text-xs text-muted-foreground">
                          {primaryColor(chatbot)}
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0 p-3">
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 px-2 hover:bg-gray-200/80 hover:text-foreground"
                      >
                        <Link href={`/dashboard/customization/${chatbot.id}`}>
                          <Palette className="h-4 w-4" />
                          Customize
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile list */}
              <div className="divide-y divide-gray-200 border-t border-gray-200 lg:hidden">
                {chatbots.map((chatbot) => (
                  <div key={chatbot.id} className="space-y-3 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                          style={{
                            backgroundColor: primaryColor(chatbot),
                          }}
                        >
                          <Palette className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {chatbot.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {websiteHost(chatbot.websiteUrl)}
                          </p>
                        </div>
                      </div>
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 px-2 hover:bg-gray-200/80 hover:text-foreground"
                      >
                        <Link href={`/dashboard/customization/${chatbot.id}`}>
                          <Palette className="h-4 w-4" />
                          Customize
                        </Link>
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-3 border-t border-gray-100 pt-2 text-xs">
                      <div>
                        <p className="mb-0.5 text-muted-foreground">Theme</p>
                        <p className="font-semibold">{themeLabel(chatbot)}</p>
                      </div>
                      <div>
                        <p className="mb-0.5 text-muted-foreground">Position</p>
                        <p className="font-semibold capitalize">
                          {positionLabel(chatbot)}
                        </p>
                      </div>
                      <div>
                        <p className="mb-0.5 text-muted-foreground">Color</p>
                        <span
                          className="mt-0.5 inline-block h-4 w-4 rounded-full border border-black/10"
                          style={{
                            backgroundColor: primaryColor(chatbot),
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}




