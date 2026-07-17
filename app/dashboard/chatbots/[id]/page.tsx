"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Code, Save, Eye, Palette, Type, Layout, Sparkles, MessageSquare, Download, Package, Ticket } from "lucide-react";
import { DEFAULT_CHATBOT_APPEARANCE, DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";

export default function ChatbotSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.id as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([]);
  const [newKnowledge, setNewKnowledge] = useState({ title: '', content: '', category: '' });
  const [editingKnowledge, setEditingKnowledge] = useState<any>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [appBaseUrl, setAppBaseUrl] = useState<string>('');
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Appearance settings
  const [appearance, setAppearance] = useState({ ...DEFAULT_CHATBOT_APPEARANCE });

  useEffect(() => {
    fetchChatbot();
    fetchKnowledge();
    fetchAppBaseUrl();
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

  const fetchAppBaseUrl = async () => {
    try {
      const res = await fetch("/api/settings/app-base-url");
      if (res.ok) {
        const data = await res.json();
        setAppBaseUrl(data.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
      } else {
        setAppBaseUrl(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
      }
    } catch (error) {
      console.error("Error fetching app base URL:", error);
      setAppBaseUrl(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
    }
  };


  const fetchChatbot = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          // Sessizce yönlendir, hata mesajı gösterme
          router.push("/dashboard/chatbots");
          return;
        }
        throw new Error("Failed to fetch chatbot");
      }

      const data = await res.json();
      setChatbot({
        ...data,
        language: data.language || 'en',
        mode: data.mode || 'auto',
        responseStyle: data.responseStyle || 'balanced',
      });

      // Load appearance settings
      if (data.appearanceSettings) {
        setAppearance({
          ...appearance,
          ...data.appearanceSettings,
        });
      } else {
        // Initialize with chatbot defaults
        setAppearance({
          ...appearance,
          primaryColor: data.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
          position: data.position || 'bottom-right',
        });
      }
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      // Sessizce yönlendir
      router.push("/dashboard/chatbots");
    } finally {
      setLoading(false);
    }
  };

  const fetchKnowledge = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setKnowledgeEntries(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Knowledge fetch error:", error);
    }
  };

  const handleAddKnowledge = async () => {
    if (!newKnowledge.title || !newKnowledge.content) {
      alert("Please fill in title and content");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newKnowledge),
      });
      setNewKnowledge({ title: '', content: '', category: '' });
      fetchKnowledge();
      alert("Knowledge entry added!");
    } catch (error) {
      console.error("Add knowledge error:", error);
      alert("Failed to add knowledge entry");
    }
  };

  const handleEditKnowledge = (entry: any) => {
    setEditingKnowledge({ ...entry });
  };

  const handleCancelEdit = () => {
    setEditingKnowledge(null);
  };

  const handleUpdateKnowledge = async () => {
    if (!editingKnowledge?.title || !editingKnowledge?.content) {
      alert("Please fill in title and content");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${editingKnowledge.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingKnowledge.title,
          content: editingKnowledge.content,
          category: editingKnowledge.category,
        }),
      });
      setEditingKnowledge(null);
      fetchKnowledge();
      alert("Knowledge entry updated!");
    } catch (error) {
      console.error("Update knowledge error:", error);
      alert("Failed to update knowledge entry");
    }
  };

  const handleDeleteKnowledge = async (entryId: string) => {
    if (!confirm("Delete this knowledge entry?")) return;

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${entryId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchKnowledge();
      setEditingKnowledge(null);
    } catch (error) {
      console.error("Delete knowledge error:", error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...chatbot,
          appearanceSettings: appearance,
          primaryColor: appearance.primaryColor,
          position: appearance.position,
          storeConnectorEnabled: !!chatbot.storeConnectorEnabled,
          storeBaseUrl: chatbot.storeBaseUrl || null,
          storeApiUsername: chatbot.storeApiUsername || null,
          storeApiPassword: chatbot.storeApiPassword || null,
        }),
      });
      alert("Settings saved!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Save failed!");
    } finally {
      setSaving(false);
    }
  };

  // Widget entegrasyon kodu
  const baseUrl = appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const widgetCode = `<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${baseUrl}/widget.js';
    script.setAttribute('data-chatbot-id', '${chatbotId}');
    document.body.appendChild(script);
  })();
</script>`;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!chatbot && !loading) {
    // Sessizce yönlendir, hiçbir şey gösterme
    return null;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 max-w-5xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {chatbot.name}
            </h1>
            <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base lg:text-lg">
              Manage and customize your chatbot settings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push(`/dashboard/chatbots/${chatbotId}/tickets`)}
              variant="outline"
              className="font-semibold"
            >
              <Ticket className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
              Support Tickets
            </Button>
            <Button onClick={handleSave} disabled={saving} className="font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all whitespace-nowrap">
              <Save className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          <div className="w-full overflow-x-auto pb-1">
            <TabsList className="inline-flex w-auto min-w-full sm:grid sm:w-full sm:grid-cols-7 h-auto">
              <TabsTrigger value="general" className="whitespace-nowrap text-xs sm:text-sm">General</TabsTrigger>
              <TabsTrigger value="appearance" className="whitespace-nowrap text-xs sm:text-sm">Appearance</TabsTrigger>
              <TabsTrigger value="ai" className="whitespace-nowrap text-xs sm:text-sm">AI Settings</TabsTrigger>
              <TabsTrigger value="training" className="whitespace-nowrap text-xs sm:text-sm">Training</TabsTrigger>
              <TabsTrigger value="language" className="whitespace-nowrap text-xs sm:text-sm">Language</TabsTrigger>
              <TabsTrigger value="integrations" className="whitespace-nowrap text-xs sm:text-sm">Integrations</TabsTrigger>
              <TabsTrigger value="embed" className="whitespace-nowrap text-xs sm:text-sm">Widget</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
                <CardDescription>
                  Configure your chatbot's basic settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Chatbot Name</Label>
                  <Input
                    id="name"
                    value={chatbot.name}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="welcome">Welcome Message</Label>
                  <Input
                    id="welcome"
                    value={chatbot.welcomeMessage}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, welcomeMessage: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="websiteUrl">Website URL</Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    placeholder="https://example.com"
                    value={chatbot.websiteUrl || ""}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, websiteUrl: e.target.value.trim() || null })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Determines which domain can access the widget. Used for CORS control.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="active"
                    checked={chatbot.isActive}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, isActive: e.target.checked })
                    }
                    className="h-4 w-4"
                  />
                  <Label htmlFor="active">Chatbot Active</Label>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-4">
            {/* Settings Panel */}
            <div className="space-y-4">
              {/* Colors */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-5 w-5" />
                    Colors
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Primary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.primaryColor}
                          onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.primaryColor}
                          onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.secondaryColor}
                          onChange={(e) => setAppearance({ ...appearance, secondaryColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.secondaryColor}
                          onChange={(e) => setAppearance({ ...appearance, secondaryColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Background</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.backgroundColor}
                          onChange={(e) => setAppearance({ ...appearance, backgroundColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.backgroundColor}
                          onChange={(e) => setAppearance({ ...appearance, backgroundColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Text Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.textColor}
                          onChange={(e) => setAppearance({ ...appearance, textColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.textColor}
                          onChange={(e) => setAppearance({ ...appearance, textColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Header Colors */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Layout className="h-5 w-5" />
                    Header Colors
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Header Background</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.headerColor}
                          onChange={(e) => setAppearance({ ...appearance, headerColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.headerColor}
                          onChange={(e) => setAppearance({ ...appearance, headerColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Header Text</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.headerTextColor}
                          onChange={(e) => setAppearance({ ...appearance, headerTextColor: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.headerTextColor}
                          onChange={(e) => setAppearance({ ...appearance, headerTextColor: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Message Colors */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Message Colors
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div>
                      <Label className="mb-2 block">User Messages</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Background</Label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={appearance.messageUserBg}
                              onChange={(e) => setAppearance({ ...appearance, messageUserBg: e.target.value })}
                              className="w-16 h-10"
                            />
                            <Input
                              type="text"
                              value={appearance.messageUserBg}
                              onChange={(e) => setAppearance({ ...appearance, messageUserBg: e.target.value })}
                              className="flex-1"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Text</Label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={appearance.messageUserText}
                              onChange={(e) => setAppearance({ ...appearance, messageUserText: e.target.value })}
                              className="w-16 h-10"
                            />
                            <Input
                              type="text"
                              value={appearance.messageUserText}
                              onChange={(e) => setAppearance({ ...appearance, messageUserText: e.target.value })}
                              className="flex-1"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label className="mb-2 block">Bot Messages</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Background</Label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={appearance.messageBotBg}
                              onChange={(e) => setAppearance({ ...appearance, messageBotBg: e.target.value })}
                              className="w-16 h-10"
                            />
                            <Input
                              type="text"
                              value={appearance.messageBotBg}
                              onChange={(e) => setAppearance({ ...appearance, messageBotBg: e.target.value })}
                              className="flex-1"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Text</Label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={appearance.messageBotText}
                              onChange={(e) => setAppearance({ ...appearance, messageBotText: e.target.value })}
                              className="w-16 h-10"
                            />
                            <Input
                              type="text"
                              value={appearance.messageBotText}
                              onChange={(e) => setAppearance({ ...appearance, messageBotText: e.target.value })}
                              className="flex-1"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Input Area */}
              <Card>
                <CardHeader>
                  <CardTitle>Input Area</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Background</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.inputBg}
                          onChange={(e) => setAppearance({ ...appearance, inputBg: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.inputBg}
                          onChange={(e) => setAppearance({ ...appearance, inputBg: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Border Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={appearance.inputBorder}
                          onChange={(e) => setAppearance({ ...appearance, inputBorder: e.target.value })}
                          className="w-16 h-10"
                        />
                        <Input
                          type="text"
                          value={appearance.inputBorder}
                          onChange={(e) => setAppearance({ ...appearance, inputBorder: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Typography & Styling */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Type className="h-5 w-5" />
                    Typography & Styling
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Font Family</Label>
                      <select
                        value={appearance.fontFamily}
                        onChange={(e) => setAppearance({ ...appearance, fontFamily: e.target.value })}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                      >
                        <option value="Inter">Inter</option>
                        <option value="Roboto">Roboto</option>
                        <option value="Open Sans">Open Sans</option>
                        <option value="Poppins">Poppins</option>
                        <option value="Montserrat">Montserrat</option>
                        <option value="Lato">Lato</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Font Size: {appearance.fontSize}px</Label>
                      <input
                        type="range"
                        min="12"
                        max="18"
                        value={appearance.fontSize}
                        onChange={(e) => setAppearance({ ...appearance, fontSize: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Button Radius: {appearance.buttonRadius}px</Label>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={appearance.buttonRadius}
                        onChange={(e) => setAppearance({ ...appearance, buttonRadius: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Message Radius: {appearance.messageRadius}px</Label>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={appearance.messageRadius}
                        onChange={(e) => setAppearance({ ...appearance, messageRadius: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Widget Radius: {appearance.widgetRadius}px</Label>
                      <input
                        type="range"
                        min="0"
                        max="30"
                        value={appearance.widgetRadius}
                        onChange={(e) => setAppearance({ ...appearance, widgetRadius: parseInt(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Shadow Intensity: {Math.round(appearance.shadowIntensity * 100)}%</Label>
                      <input
                        type="range"
                        min="0"
                        max="50"
                        value={appearance.shadowIntensity * 100}
                        onChange={(e) => setAppearance({ ...appearance, shadowIntensity: parseInt(e.target.value) / 100 })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Position & Behavior */}
              <Card>
                <CardHeader>
                  <CardTitle>Position & Behavior</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Widget Position</Label>
                      <select
                        value={appearance.position}
                        onChange={(e) => setAppearance({ ...appearance, position: e.target.value })}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                      >
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="top-right">Top Right</option>
                        <option value="top-left">Top Left</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Button Style</Label>
                      <select
                        value={appearance.buttonStyle}
                        onChange={(e) => setAppearance({ ...appearance, buttonStyle: e.target.value })}
                        className="w-full h-10 px-3 rounded-md border border-input bg-background"
                      >
                        <option value="gradient">Gradient</option>
                        <option value="solid">Solid</option>
                        <option value="outline">Outline</option>
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Preview Toggle Button */}
            {!previewOpen && (
              <div className="fixed bottom-6 right-6 z-50">
                <Button
                  onClick={() => setPreviewOpen(true)}
                  className="shadow-lg"
                  size="lg"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Show Live Preview
                </Button>
              </div>
            )}

            {/* Fixed Preview Widget - Bottom Right */}
            {previewOpen && (
              <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] shadow-2xl border-2 border-gray-300 rounded-lg overflow-hidden bg-gray-100" style={{ maxWidth: 'calc(100vw - 48px)' }}>
                <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-md flex items-center justify-between gap-2 text-xs font-semibold z-10 w-[calc(100%-16px)]">
                  <div className="flex items-center gap-2">
                    <Eye className="h-3 w-3" />
                    Live Preview
                  </div>
                  <button
                    onClick={() => setPreviewOpen(false)}
                    className="hover:bg-gray-200 rounded-full p-1 transition-colors"
                    aria-label="Close preview"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </div>
                <iframe
                  key={JSON.stringify(appearance)}
                  id="widget-preview-iframe"
                  src={`/widget-preview?chatbotId=${chatbotId}&settings=${encodeURIComponent(JSON.stringify(appearance))}`}
                  className="w-full h-full border-0"
                  style={{ pointerEvents: 'auto' }}
                  title="Widget Preview"
                />
              </div>
            )}
          </TabsContent>

          <TabsContent value="ai" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>AI Settings</CardTitle>
                <CardDescription>
                  Configure artificial intelligence settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="aiEnabled"
                    checked={chatbot.aiEnabled}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, aiEnabled: e.target.checked })
                    }
                    className="h-4 w-4"
                  />
                  <Label htmlFor="aiEnabled">AI Enabled</Label>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model">AI Model</Label>
                  {isDemoMode && (
                    <p className="text-xs text-muted-foreground mb-1">
                      AI Model cannot be changed in demo mode
                    </p>
                  )}
                  <select
                    id="model"
                    value={chatbot.aiModel}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, aiModel: e.target.value })
                    }
                    disabled={isDemoMode}
                    className="w-full h-10 px-3 rounded-md border border-input bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    <option value="gpt-4">GPT-4</option>
                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                    <option value="gpt-4o">GPT-4o</option>
                    <option value="gpt-4o-mini">GPT-4o Mini</option>
                    <option value="gpt-5">GPT-5</option>
                    <option value="gpt-5-turbo">GPT-5 Turbo</option>
                    <option value="gpt-5o">GPT-5o</option>
                    <option value="gpt-5o-mini">GPT-5o Mini</option>
                    <option value="o1">O1</option>
                    <option value="o1-preview">O1 Preview</option>
                    <option value="o1-mini">O1 Mini</option>
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                    <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                    <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                  </select>
                </div>

                <div className="space-y-3">
                  <Label>Response Style</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div
                      className={`cursor-pointer border rounded-lg p-3 transition-all ${chatbot.responseStyle === 'strict'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                        : 'hover:border-gray-400'
                        }`}
                      onClick={() => setChatbot({ ...chatbot, responseStyle: 'strict' })}
                    >
                      <div className="font-medium text-sm mb-1">Strict</div>
                      <div className="text-xs text-muted-foreground">
                        Uses ONLY the knowledge base. Says "I don't know" if no info is found.
                      </div>
                    </div>

                    <div
                      className={`cursor-pointer border rounded-lg p-3 transition-all ${chatbot.responseStyle === 'balanced'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                        : 'hover:border-gray-400'
                        }`}
                      onClick={() => setChatbot({ ...chatbot, responseStyle: 'balanced' })}
                    >
                      <div className="font-medium text-sm mb-1">Balanced</div>
                      <div className="text-xs text-muted-foreground">
                        Prioritizes knowledge base but can chat about general topics. (Recommended)
                      </div>
                    </div>

                    <div
                      className={`cursor-pointer border rounded-lg p-3 transition-all ${chatbot.responseStyle === 'creative'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-500'
                        : 'hover:border-gray-400'
                        }`}
                      onClick={() => setChatbot({ ...chatbot, responseStyle: 'creative' })}
                    >
                      <div className="font-medium text-sm mb-1">Creative</div>
                      <div className="text-xs text-muted-foreground">
                        Uses knowledge flexibly, adds commentary, and chats creatively.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="instructions">AI Instructions</Label>
                  <textarea
                    id="instructions"
                    value={chatbot.aiInstructions}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, aiInstructions: e.target.value })
                    }
                    className="w-full min-h-[120px] px-3 py-2 rounded-md border border-input bg-background"
                    placeholder="Describe how the AI should behave..."
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="training" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Knowledge Base</CardTitle>
                <CardDescription>
                  Train your chatbot with custom knowledge
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="kb-title">Entry Title</Label>
                  <Input
                    id="kb-title"
                    placeholder="e.g., Business Hours, Return Policy"
                    value={newKnowledge.title}
                    onChange={(e) => setNewKnowledge({ ...newKnowledge, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kb-content">Content</Label>
                  <textarea
                    id="kb-content"
                    className="w-full min-h-[150px] px-3 py-2 rounded-md border border-input bg-background"
                    placeholder="Add information about your products, services, FAQs, policies, etc.&#10;&#10;Example:&#10;Q: What are your business hours?&#10;A: We are open Monday-Friday, 9 AM - 6 PM."
                    value={newKnowledge.content}
                    onChange={(e) => setNewKnowledge({ ...newKnowledge, content: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kb-category">Category (Optional)</Label>
                  <Input
                    id="kb-category"
                    placeholder="e.g., FAQ, Policies, Products"
                    value={newKnowledge.category}
                    onChange={(e) => setNewKnowledge({ ...newKnowledge, category: e.target.value })}
                  />
                </div>
                <Button onClick={handleAddKnowledge} className="w-full">
                  Add Knowledge Entry
                </Button>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Knowledge Base Entries</h4>
                    <span className="text-sm text-muted-foreground">{knowledgeEntries.length} entries</span>
                  </div>
                  {knowledgeEntries.length === 0 ? (
                    <div className="p-4 bg-muted rounded-lg text-center text-sm text-muted-foreground">
                      No knowledge entries yet. Add your first entry above.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {knowledgeEntries.map((entry) => (
                        <div key={entry.id}>
                          {editingKnowledge?.id === entry.id ? (
                            /* Edit Mode */
                            <div className="p-4 border-2 border-blue-500 rounded-lg bg-blue-50">
                              <div className="space-y-3">
                                <div>
                                  <Label htmlFor="edit-title">Title</Label>
                                  <Input
                                    id="edit-title"
                                    value={editingKnowledge.title}
                                    onChange={(e) => setEditingKnowledge({ ...editingKnowledge, title: e.target.value })}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="edit-category">Category (Optional)</Label>
                                  <Input
                                    id="edit-category"
                                    value={editingKnowledge.category || ''}
                                    onChange={(e) => setEditingKnowledge({ ...editingKnowledge, category: e.target.value })}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="edit-content">Content</Label>
                                  <textarea
                                    id="edit-content"
                                    value={editingKnowledge.content}
                                    onChange={(e) => setEditingKnowledge({ ...editingKnowledge, content: e.target.value })}
                                    className="w-full min-h-[150px] px-3 py-2 rounded-md border border-input bg-background mt-1"
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <Button onClick={handleUpdateKnowledge} className="flex-1">
                                    <Save className="h-4 w-4 mr-2" />
                                    Update
                                  </Button>
                                  <Button onClick={handleCancelEdit} variant="outline" className="flex-1">
                                    Cancel
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteKnowledge(entry.id)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* View Mode */
                            <div
                              className="p-4 border rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-all"
                              onClick={() => handleEditKnowledge(entry)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h5 className="font-medium">{entry.title}</h5>
                                  {entry.category && (
                                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded mt-1 inline-block">
                                      {entry.category}
                                    </span>
                                  )}
                                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{entry.content}</p>
                                  <p className="text-xs text-muted-foreground mt-2">
                                    Click to edit
                                  </p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteKnowledge(entry.id);
                                  }}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  Delete
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-sm text-muted-foreground">
                  💡 Tip: The more specific information you provide, the better your chatbot will respond to customer questions.
                </div>
              </CardContent>
            </Card>

          </TabsContent>

          <TabsContent value="language" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Language Settings</CardTitle>
                <CardDescription>
                  Set the language for your chatbot responses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="language">Chatbot Language</Label>
                  <select
                    id="language"
                    value={chatbot.language || "en"}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, language: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  >
                    <option value="en">🇬🇧 English</option>
                    <option value="tr">🇹🇷 Türkçe</option>
                    <option value="es">🇪🇸 Español</option>
                    <option value="fr">🇫🇷 Français</option>
                    <option value="de">🇩🇪 Deutsch</option>
                    <option value="it">🇮🇹 Italiano</option>
                    <option value="pt">🇵🇹 Português</option>
                    <option value="ru">🇷🇺 Русский</option>
                    <option value="ja">🇯🇵 日本語</option>
                    <option value="zh">🇨🇳 中文 (简体)</option>
                    <option value="zh-TW">🇹🇼 中文 (繁體)</option>
                    <option value="ar">🇸🇦 العربية</option>
                    <option value="hi">🇮🇳 हिन्दी</option>
                    <option value="ko">🇰🇷 한국어</option>
                    <option value="nl">🇳🇱 Nederlands</option>
                    <option value="pl">🇵🇱 Polski</option>
                    <option value="sv">🇸🇪 Svenska</option>
                    <option value="da">🇩🇰 Dansk</option>
                    <option value="no">🇳🇴 Norsk</option>
                    <option value="fi">🇫🇮 Suomi</option>
                    <option value="cs">🇨🇿 Čeština</option>
                    <option value="hu">🇭🇺 Magyar</option>
                    <option value="ro">🇷🇴 Română</option>
                    <option value="bg">🇧🇬 Български</option>
                    <option value="hr">🇭🇷 Hrvatski</option>
                    <option value="sk">🇸🇰 Slovenčina</option>
                    <option value="sl">🇸🇮 Slovenščina</option>
                    <option value="el">🇬🇷 Ελληνικά</option>
                    <option value="he">🇮🇱 עברית</option>
                    <option value="th">🇹🇭 ไทย</option>
                    <option value="vi">🇻🇳 Tiếng Việt</option>
                    <option value="id">🇮🇩 Bahasa Indonesia</option>
                    <option value="ms">🇲🇾 Bahasa Melayu</option>
                    <option value="tl">🇵🇭 Tagalog</option>
                    <option value="uk">🇺🇦 Українська</option>
                    <option value="be">🇧🇾 Беларуская</option>
                    <option value="sr">🇷🇸 Srpski</option>
                    <option value="mk">🇲🇰 Македонски</option>
                    <option value="sq">🇦🇱 Shqip</option>
                    <option value="lv">🇱🇻 Latviešu</option>
                    <option value="lt">🇱🇹 Lietuvių</option>
                    <option value="et">🇪🇪 Eesti</option>
                    <option value="is">🇮🇸 Íslenska</option>
                    <option value="ga">🇮🇪 Gaeilge</option>
                    <option value="mt">🇲🇹 Malti</option>
                    <option value="ca">🇪🇸 Català</option>
                    <option value="eu">🇪🇸 Euskara</option>
                    <option value="gl">🇪🇸 Galego</option>
                    <option value="cy">🇬🇧 Cymraeg</option>
                    <option value="br">🇫🇷 Brezhoneg</option>
                    <option value="sw">🇹🇿 Kiswahili</option>
                    <option value="af">🇿🇦 Afrikaans</option>
                    <option value="zu">🇿🇦 isiZulu</option>
                    <option value="xh">🇿🇦 isiXhosa</option>
                    <option value="bn">🇧🇩 বাংলা</option>
                    <option value="ta">🇮🇳 தமிழ்</option>
                    <option value="te">🇮🇳 తెలుగు</option>
                    <option value="mr">🇮🇳 मराठी</option>
                    <option value="gu">🇮🇳 ગુજરાતી</option>
                    <option value="kn">🇮🇳 ಕನ್ನಡ</option>
                    <option value="ml">🇮🇳 മലയാളം</option>
                    <option value="pa">🇮🇳 ਪੰਜਾਬੀ</option>
                    <option value="ur">🇵🇰 اردو</option>
                    <option value="fa">🇮🇷 فارسی</option>
                    <option value="az">🇦🇿 Azərbaycan</option>
                    <option value="kk">🇰🇿 Қазақ</option>
                    <option value="uz">🇺🇿 Oʻzbek</option>
                    <option value="ky">🇰🇬 Кыргызча</option>
                    <option value="mn">🇲🇳 Монгол</option>
                    <option value="ne">🇳🇵 नेपाली</option>
                    <option value="si">🇱🇰 සිංහල</option>
                    <option value="my">🇲🇲 မြန်မာ</option>
                    <option value="km">🇰🇭 ខ្មែរ</option>
                    <option value="lo">🇱🇦 ລາວ</option>
                    <option value="ka">🇬🇪 ქართული</option>
                    <option value="hy">🇦🇲 Հայերեն</option>
                    <option value="am">🇪🇹 አማርኛ</option>
                    <option value="ha">🇳🇬 Hausa</option>
                    <option value="yo">🇳🇬 Yorùbá</option>
                    <option value="ig">🇳🇬 Igbo</option>
                    <option value="pt-BR">🇧🇷 Português (Brasil)</option>
                    <option value="es-MX">🇲🇽 Español (México)</option>
                    <option value="es-AR">🇦🇷 Español (Argentina)</option>
                    <option value="es-CO">🇨🇴 Español (Colombia)</option>
                    <option value="fr-CA">🇨🇦 Français (Canada)</option>
                    <option value="en-US">🇺🇸 English (US)</option>
                    <option value="en-GB">🇬🇧 English (UK)</option>
                    <option value="en-AU">🇦🇺 English (Australia)</option>
                    <option value="en-CA">🇨🇦 English (Canada)</option>
                    <option value="en-NZ">🇳🇿 English (New Zealand)</option>
                    <option value="en-ZA">🇿🇦 English (South Africa)</option>
                    <option value="en-IE">🇮🇪 English (Ireland)</option>
                  </select>
                </div>

                <div className="p-4 bg-muted rounded-lg space-y-2">
                  <p className="font-medium text-sm">Language-specific settings:</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>✓ AI will respond in the selected language</li>
                    <li>✓ Welcome message will be translated</li>
                    <li>✓ Widget interface will adapt to the language</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <Label>Custom Language Instructions (Optional)</Label>
                  <textarea
                    className="w-full min-h-[100px] px-3 py-2 rounded-md border border-input bg-background"
                    placeholder="Add specific language preferences or tone guidelines...&#10;Example: Use formal language, avoid slang, be professional."
                    value={chatbot.languageInstructions || ""}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, languageInstructions: e.target.value })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="integrations" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Optional Store Connector
                </CardTitle>
                <CardDescription>
                  Optional. Most chatbots should rely on the Training / Knowledge Base tab.
                  Enable this only if you want the bot to look up products or orders from your store API.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="storeConnectorEnabled"
                      checked={!!chatbot.storeConnectorEnabled}
                      onChange={(e) =>
                        setChatbot({
                          ...chatbot,
                          storeConnectorEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <Label htmlFor="storeConnectorEnabled" className="font-semibold">
                      Enable store connector
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    When enabled, the chatbot can call your store&apos;s REST API for catalog or order lookups.
                    Leave this off if you only use the knowledge base.
                  </p>
                </div>

                {chatbot.storeConnectorEnabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="storeBaseUrl">Store base URL</Label>
                      <Input
                        id="storeBaseUrl"
                        type="url"
                        placeholder="https://your-store.example.com"
                        value={chatbot.storeBaseUrl || ""}
                        onChange={(e) =>
                          setChatbot({ ...chatbot, storeBaseUrl: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="storeApiUsername">API username</Label>
                      <Input
                        id="storeApiUsername"
                        type="text"
                        placeholder="api-user"
                        value={chatbot.storeApiUsername || ""}
                        onChange={(e) =>
                          setChatbot({ ...chatbot, storeApiUsername: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="storeApiPassword">API password / token</Label>
                      <PasswordInput
                        id="storeApiPassword"
                        placeholder="••••••••"
                        value={chatbot.storeApiPassword || ""}
                        onChange={(e) =>
                          setChatbot({ ...chatbot, storeApiPassword: e.target.value })
                        }
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="embed" className="space-y-4">
            <Tabs defaultValue="html" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="html">HTML Integration</TabsTrigger>
                <TabsTrigger value="wordpress">WordPress Plugin</TabsTrigger>
              </TabsList>

              <TabsContent value="html" className="space-y-4">
                {/* Manual Integration Code */}
                <Card>
                  <CardHeader>
                    <CardTitle>Widget Integration Code</CardTitle>
                    <CardDescription>
                      Add the following code to your website manually
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      The base URL in the code below is automatically set from Admin → Settings → Contact. You can change it there if needed.
                    </p>
                    <div className="relative">
                      <pre className="bg-muted p-4 rounded-md overflow-x-auto">
                        <code>{widgetCode}</code>
                      </pre>
                      <Button
                        size="sm"
                        variant="outline"
                        className="absolute top-2 right-2"
                        onClick={() => {
                          navigator.clipboard.writeText(widgetCode);
                          alert("Code copied!");
                        }}
                      >
                        <Code className="mr-2 h-4 w-4" />
                        Copy
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-semibold">Installation Steps:</h4>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Copy the code above</li>
                        <li>Open your website's HTML file</li>
                        <li>Paste the code just before the &lt;/body&gt; tag</li>
                        <li>Save the file and refresh the page</li>
                      </ol>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="wordpress" className="space-y-4">
                {/* WordPress Plugin Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      WordPress Plugin
                    </CardTitle>
                    <CardDescription>
                      Download and install the WordPress plugin for easy integration
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-muted rounded-lg space-y-3">
                      <p className="text-sm text-muted-foreground">
                        The WordPress plugin automatically includes your Chatbot ID and Base URL. Just install and activate!
                      </p>
                      <Button
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem("token");
                            const response = await fetch(`/api/chatbots/${chatbotId}/wordpress-plugin`, {
                              headers: {
                                Authorization: `Bearer ${token}`,
                              },
                            });

                            if (!response.ok) {
                              throw new Error("Failed to download plugin");
                            }

                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `chatflow-widget-${chatbotId}.zip`;
                            document.body.appendChild(a);
                            a.click();
                            window.URL.revokeObjectURL(url);
                            document.body.removeChild(a);
                          } catch (error) {
                            console.error("Download error:", error);
                            alert("Failed to download plugin. Please try again.");
                          }
                        }}
                        className="w-full"
                      >
                        <Download className="mr-2 h-4 w-4" />
                        Download WordPress Plugin
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm">Installation Steps:</h4>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Download the plugin ZIP file above</li>
                        <li>Go to WordPress Admin → Plugins → Add New</li>
                        <li>Click "Upload Plugin" and select the downloaded ZIP file</li>
                        <li>Click "Install Now" and then "Activate Plugin"</li>
                        <li>Go to Settings → ChatFlow and verify your Chatbot ID is pre-filled</li>
                        <li>Enable the widget and save settings</li>
                      </ol>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

