"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Code, Save, Eye, MessageSquare, Download, Package } from "lucide-react";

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
  const [appBaseUrl, setAppBaseUrl] = useState<string>('');

  useEffect(() => {
    fetchChatbot();
    fetchKnowledge();
    fetchAppBaseUrl();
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
          // Redirect silently, don't show error message
          router.push("/dashboard/chatbots");
          return;
        }
        throw new Error("Failed to fetch chatbot");
      }

      const data = await res.json();
      setChatbot({
        ...data,
        mode: data.mode || 'auto',
        responseStyle: data.responseStyle || 'balanced',
      });
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      // Redirect silently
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
    // Redirect silently, don't show anything
    return null;
  }

  return (
    <DashboardLayout
      title={`Chatbot: ${chatbot?.name || ""}`}
      description="Manage and customize your chatbot settings"
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button onClick={handleSave} disabled={saving} className="font-semibold shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all whitespace-nowrap">
              <Save className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <Tabs defaultValue="general">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="general" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  General
                </TabsTrigger>
                <TabsTrigger value="training" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  Training
                </TabsTrigger>
              </TabsList>
              <TabsContent value="general">
                <section className="space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold">General Settings</h2>
                    <p className="text-sm text-muted-foreground">Configure your chatbot's basic settings</p>
                  </div>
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
                </section>
              </TabsContent>
              <TabsContent value="training">
                <section className="space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold">Knowledge Base</h2>
                    <p className="text-sm text-muted-foreground">Manage training data and knowledge for your chatbot</p>
                  </div>
              <div className="space-y-4">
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
              </div>
                </section>
              </TabsContent>
            </Tabs>
          </div>
          <div className="space-y-4">
            <Tabs defaultValue="ai">
<TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="ai" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  AI Settings
                </TabsTrigger>
                <TabsTrigger value="integration" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  Integration
                </TabsTrigger>
              </TabsList>
              <TabsContent value="ai">
                <section className="space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold">AI Settings</h2>
                    <p className="text-sm text-muted-foreground">Configure artificial intelligence settings</p>
                  </div>
              <div className="space-y-4">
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
                  <select
                    id="model"
                    value={chatbot.aiModel}
                    onChange={(e) =>
                      setChatbot({ ...chatbot, aiModel: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  >
                    <option value="openai/gpt-oss-120b">GPT-OSS 120B (Groq)</option>
                    <option value="openai/gpt-oss-20b">GPT-OSS 20B (Groq)</option>
                    <option value="qwen/qwen3.6-27b">Qwen 3.6 27B (Groq)</option>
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
              </div>
                </section>
              </TabsContent>
              <TabsContent value="integration">
                <section className="space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      Integrations
                    </h2>
                    <p className="text-sm text-muted-foreground">Optional. Connect your store and embed the widget</p>
                  </div>
              <div className="space-y-4">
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
              </div>
                  <div className="border-t border-gray-200 pt-4">
            <Tabs defaultValue="html" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="html" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  HTML Integration
                </TabsTrigger>
                <TabsTrigger value="wordpress" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                  WordPress Plugin
                </TabsTrigger>
              </TabsList>

              <TabsContent value="html" className="space-y-4">
                {/* Manual Integration Code */}
                <section className="space-y-4 border-b border-gray-200 pb-6">
                  <div>
                    <h2 className="text-sm font-semibold">Widget Integration Code</h2>
                    <p className="text-sm text-muted-foreground">
                      Add the following code to your website manually
                    </p>
                  </div>
                  <div className="space-y-4">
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
                  </div>
                </section>
              </TabsContent>

              <TabsContent value="wordpress" className="space-y-4">
                {/* WordPress Plugin Section */}
                <section className="space-y-4 border-b border-gray-200 pb-6">
                  <div>
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <Package className="h-5 w-5" />
                      WordPress Plugin
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Download and install the WordPress plugin for easy integration
                    </p>
                  </div>
                  <div className="space-y-4">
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
                            a.download = `ics-widget-${chatbotId}.zip`;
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
                        <li>Go to Settings → {process.env.NEXT_PUBLIC_NAVBAR_NAME || "ICS"} and verify your Chatbot ID is pre-filled</li>
                        <li>Enable the widget and save settings</li>
                      </ol>
                    </div>
                  </div>
                </section>
              </TabsContent>
            </Tabs>
                  </div>
                </section>
              </TabsContent>
            </Tabs>
          </div>
          </div>
      </div>
    </DashboardLayout>
  );
}

