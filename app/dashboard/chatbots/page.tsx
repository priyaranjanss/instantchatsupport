"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Bot, Settings, Trash2, Eye, AlertCircle, Info } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DEFAULT_CHATBOT_APPEARANCE, DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";
import { useRequireSubscription } from "@/components/subscription-context";
import { requestJson } from "@/lib/api-errors";

export default function ChatbotsPage() {
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [newChatbotName, setNewChatbotName] = useState("");
  const [newChatbotWebsite, setNewChatbotWebsite] = useState("");
  const [creating, setCreating] = useState(false);
  const [previewChatbot, setPreviewChatbot] = useState<string | null>(null);
  const [previewSettings, setPreviewSettings] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const { guardAction } = useRequireSubscription();

  useEffect(() => {
    fetchChatbots();
    // Check if demo mode is enabled
    const checkDemoMode = async () => {
      try {
        const res = await fetch("/api/demo-mode");
        if (res.ok) {
          const data = await res.json();
          setIsDemoMode(data.isDemoMode || false);
        }
      } catch (error) {
        console.error("Demo mode check error:", error);
      }
    };
    checkDemoMode();
  }, []);

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      // Hata kontrolü - eğer error varsa veya array değilse boş array set et
      if (res.ok && Array.isArray(data)) {
        setChatbots(data);
      } else {
        console.error("Chatbots fetch error:", data);
        setChatbots([]);
      }
    } catch (error) {
      console.error("Chatbots fetch error:", error);
      setChatbots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    await guardAction(async () => {
    // Check if demo mode is enabled
    if (isDemoMode) {
      alert("Please use the test chatbot in demo mode.");
      setOpen(false);
      return;
    }
    
    if (!newChatbotName.trim()) return;

    setCreating(true);
    setError(null);
    setLimitInfo(null);

    const token = localStorage.getItem("token");
    const { data, error: apiError } = await requestJson<{
      limitInfo?: typeof limitInfo;
    }>(
      "/api/chatbots",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newChatbotName,
          websiteUrl: newChatbotWebsite.trim() || null,
        }),
      },
      "Failed to create chatbot"
    );

    if (apiError) {
      setError(apiError);
      if (data?.limitInfo) setLimitInfo(data.limitInfo);
    } else {
      setNewChatbotName("");
      setNewChatbotWebsite("");
      setOpen(false);
      setError(null);
      setLimitInfo(null);
      fetchChatbots();
    }
    setCreating(false);
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this chatbot?")) return;

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchChatbots();
    } catch (error) {
      console.error("Delete chatbot error:", error);
    }
  };

  const handlePreview = async (chatbot: any) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbot.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      const settings = {
        ...DEFAULT_CHATBOT_APPEARANCE,
        ...(data.appearanceSettings || {}),
        primaryColor: data.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
        position: data.position || DEFAULT_CHATBOT_APPEARANCE.position,
      };
      
      setPreviewSettings(settings);
      setPreviewChatbot(chatbot.id);
    } catch (error) {
      console.error("Preview error:", error);
    }
  };

  return (
    <PremiumProtection>
      <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              My Chatbots
            </h1>
            <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base lg:text-lg">
              Manage and customize your chatbots
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {isDemoMode && (
              <Button
                variant="outline"
                className="font-semibold text-xs sm:text-sm"
                onClick={() => {
                  window.open("http://212.64.201.82:3000/demo-chat.html", "_blank");
                }}
              >
                <Bot className="mr-1 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Test Chatbot</span>
                <span className="sm:hidden">Test</span>
              </Button>
            )}
            <Dialog 
            open={open} 
            onOpenChange={(isOpen) => {
              setOpen(isOpen);
              if (isOpen) {
                // Dialog açıldığında form state'lerini temizle
                setNewChatbotName("");
                setNewChatbotWebsite("");
                setError(null);
                setLimitInfo(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button 
                className="font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all relative z-10 text-xs sm:text-sm"
                onClick={(e) => {
                  if (isDemoMode) {
                    e.preventDefault();
                    alert("Please use the test chatbot in demo mode.");
                  }
                }}
              >
                <Plus className="mr-1 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">New Chatbot</span>
                <span className="sm:hidden">New</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-md sm:w-full">
              <DialogHeader>
                <DialogTitle className="text-xl sm:text-2xl">Create New Chatbot</DialogTitle>
                <DialogDescription className="text-sm sm:text-base">
                  Create a new chatbot and add it to your website
                </DialogDescription>
              </DialogHeader>
              {isDemoMode && (
                <Alert variant="warning">
                  <AlertCircle />
                  <div>
                    <p className="font-semibold text-yellow-800 dark:text-yellow-200">
                      Demo Mode Active
                    </p>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                      Please use the test chatbot in demo mode.
                    </p>
                  </div>
                </Alert>
              )}
              <form onSubmit={handleCreate} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-semibold">Chatbot Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Customer Support Bot"
                    value={newChatbotName}
                    onChange={(e) => setNewChatbotName(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website" className="text-sm font-semibold">Website URL</Label>
                  <Input
                    id="website"
                    type="url"
                    placeholder="https://example.com"
                    value={newChatbotWebsite}
                    onChange={(e) => setNewChatbotWebsite(e.target.value)}
                    className="h-11"
                  />
                  <p className="text-xs text-muted-foreground">Specify which website this chatbot is for</p>
                </div>
                
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle />
                    <div>
                      <AlertDescription className="font-semibold">{error}</AlertDescription>
                      {limitInfo && (
                        <div className="mt-2 space-y-1 text-sm">
                          <p>Mevcut: {limitInfo.currentCount} / {limitInfo.maxAllowed === -1 ? "Sınırsız" : limitInfo.maxAllowed}</p>
                          <p className="text-xs">Plan: {limitInfo.plan}</p>
                          {limitInfo.maxAllowed !== -1 && (
                            <p className="text-xs opacity-80">
                              Daha fazla chatbot için planınızı yükseltin.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </Alert>
                )}

                {limitInfo && limitInfo.maxAllowed !== -1 && (
                  <div className="flex items-start gap-2 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                    <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-primary">Limit Bilgisi</p>
                      <p className="text-muted-foreground mt-1">
                        {limitInfo.currentCount} / {limitInfo.maxAllowed} chatbot kullanıyorsunuz.
                      </p>
                      <Link href="/plans" className="text-primary hover:underline text-xs font-medium mt-1 inline-block">
                        Planı yükselt →
                      </Link>
                    </div>
                  </div>
                )}

                <Button type="submit" className="w-full h-11 font-semibold" disabled={creating}>
                  {creating ? "Creating..." : "Create"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-muted-foreground">Loading...</p>
            </div>
          </div>
        ) : !Array.isArray(chatbots) || chatbots.length === 0 ? (
          <Card className="border-2 border-dashed">
            <CardHeader className="text-center py-8 sm:py-12">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Bot className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
              </div>
              <CardTitle className="text-xl sm:text-2xl">No Chatbots Yet</CardTitle>
              <CardDescription className="text-sm sm:text-base">
                Click the button above to create your first chatbot
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {Array.isArray(chatbots) && chatbots.map((chatbot) => (
              <Card key={chatbot.id} className="border-2 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden group relative">
                <div 
                  className="absolute inset-0 opacity-5 transition-opacity group-hover:opacity-10 pointer-events-none"
                  style={{ background: `linear-gradient(135deg, ${chatbot.primaryColor}20 0%, ${chatbot.primaryColor}40 100%)` }}
                />
                <CardHeader className="relative">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2 sm:space-x-3">
                      <div
                        className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl shadow-lg transition-transform group-hover:scale-110"
                        style={{ backgroundColor: chatbot.primaryColor }}
                      >
                        <Bot className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-base sm:text-lg lg:text-xl font-bold">{chatbot.name}</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">
                          {chatbot._count.conversations} conversations
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="relative space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between p-2 sm:p-3 bg-muted/50 rounded-lg">
                    <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                      Status
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-full px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm font-semibold ${
                        chatbot.isActive
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full animate-pulse ${chatbot.isActive ? "bg-brand-green-dark" : "bg-gray-400"}`} />
                      {chatbot.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  
                  <div className="flex gap-2 relative z-10">
                    <Link href={`/dashboard/chatbots/${chatbot.id}`} className="flex-1 relative z-10">
                      <Button variant="default" className="w-full font-semibold relative z-10 text-xs sm:text-sm h-9 sm:h-10">
                        <Settings className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Settings
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handlePreview(chatbot)}
                      className="hover:bg-primary hover:text-primary-foreground transition-colors h-9 w-9 sm:h-10 sm:w-10"
                      title="Preview Widget"
                    >
                      <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(chatbot.id)}
                      className="hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors h-9 w-9 sm:h-10 sm:w-10"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Preview Widget - Sadece tablet ve üzeri ekranlarda göster */}
      {previewChatbot && previewSettings && (
        <div className="hidden md:block fixed bottom-4 right-4 lg:bottom-6 lg:right-6 z-50 w-[320px] h-[500px] md:w-[350px] md:h-[550px] lg:w-[400px] lg:h-[600px] shadow-2xl border-2 border-gray-300 rounded-lg overflow-hidden bg-gray-100">
          <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg shadow-md flex items-center justify-between gap-2 text-xs font-semibold z-10 w-[calc(100%-16px)]">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Eye className="h-3 w-3" />
              <span className="text-[10px] sm:text-xs">Live Preview</span>
            </div>
            <button
              onClick={() => {
                setPreviewChatbot(null);
                setPreviewSettings(null);
              }}
              className="hover:bg-gray-200 rounded-full p-0.5 sm:p-1 transition-colors"
              aria-label="Close preview"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
          <iframe
            key={previewChatbot}
            id="widget-preview-iframe"
            src={`/widget-preview?chatbotId=${previewChatbot}&settings=${encodeURIComponent(JSON.stringify(previewSettings))}`}
            className="w-full h-full border-0"
            style={{ pointerEvents: 'auto' }}
            title="Widget Preview"
          />
        </div>
      )}
    </DashboardLayout>
    </PremiumProtection>
  );
}
