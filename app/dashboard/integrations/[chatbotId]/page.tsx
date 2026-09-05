"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Code, Save, ArrowLeft, Download, Package, Globe, Sparkles } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";

export default function IntegrationsDetailPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [appBaseUrl, setAppBaseUrl] = useState<string>("");
  const [widgetTab, setWidgetTab] = useState<string>("html");

  useEffect(() => {
    fetchChatbot();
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
          router.push("/dashboard/integrations");
          return;
        }
        throw new Error("Failed to fetch chatbot");
      }

      const data = await res.json();
      setChatbot(data);
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      router.push("/dashboard/integrations");
    } finally {
      setLoading(false);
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
      alert("Integration settings saved!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Save failed!");
    } finally {
      setSaving(false);
    }
  };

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
    return null;
  }

  return (
    <DashboardLayout
      title={`Integrations: ${chatbot?.name || ""}`}
      description="Manage widget and store integrations"
    >
      <div className="space-y-5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/dashboard/integrations")}
          className="-ml-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Integrations
        </Button>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Store Connector */}
          <section>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>Store Connector</CardTitle>
                    <CardDescription>Connect your store&apos;s REST API for catalog or order lookups</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="storeConnectorEnabled"
                    checked={!!chatbot.storeConnectorEnabled}
                    onChange={(e) =>
                      setChatbot((prev: any) => ({
                        ...prev,
                        storeConnectorEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="storeConnectorEnabled" className="font-semibold cursor-pointer">
                    Enable store connector
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  When enabled, the chatbot can call your store&apos;s REST API for catalog or order lookups.
                  Leave this off if you only use the knowledge base.
                </p>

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
              <CardFooter className="justify-end border-t border-gray-100 pt-4">
                <Button onClick={handleSave} disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save Store Settings"}
                </Button>
              </CardFooter>
            </Card>
          </section>

          {/* Widget Embed */}
          <section>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>Widget Embed</CardTitle>
                    <CardDescription>Embed the chatbot widget on your website</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <p className="text-sm text-muted-foreground">
                  The base URL in the code below is automatically set from Admin → Settings → Contact. You can change it there if needed.
                </p>
                <Tabs defaultValue="html" onValueChange={setWidgetTab} className="w-full">
                  <TabsList className="w-full p-0">
                    <TabsTrigger value="html" className="flex-1">HTML Integration</TabsTrigger>
                    <TabsTrigger value="wordpress" className="flex-1">WordPress Plugin</TabsTrigger>
                  </TabsList>

                  <TabsContent value="html" className="space-y-4 pt-4">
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
                      <h4 className="font-semibold text-sm">Installation Steps:</h4>
                      <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Copy the code above</li>
                        <li>Open your website&apos;s HTML file</li>
                        <li>Paste the code just before the {"</body>"} tag</li>
                        <li>Save the file and refresh the page</li>
                      </ol>
                    </div>
                  </TabsContent>

                  <TabsContent value="wordpress" className="space-y-4 pt-4">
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
                  </TabsContent>
                </Tabs>
              </CardContent>
              <CardFooter className="justify-end border-t border-gray-100 pt-4">
                <Button variant="ghost" onClick={handleSave} disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save Settings"}
                </Button>
              </CardFooter>
            </Card>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}