"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Code, Save, Download, Package, Globe, Copy, Check, Bot, Zap, ExternalLink } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function IntegrationsDetailPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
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

  const handleCopyCode = () => {
    navigator.clipboard.writeText(widgetCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
      <PremiumProtection>
        <DashboardLayout>
          <LoadingSpinner icon={Package} label="Loading Integration Suite..." />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  if (!chatbot && !loading) {
    return null;
  }

  const botColor = chatbot?.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR;

  return (
    <PremiumProtection>
      <DashboardLayout
        title={`Integrations: ${chatbot?.name || ""}`}
        description="Configure website embed script, WordPress plugin, and API store connectors"
      >
        <div className="space-y-4">


          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* CARD 1: WIDGET EMBED & WORDPRESS */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-foreground">Website Widget Embed</h3>
                    <p className="text-xs text-muted-foreground">Add chatbot to HTML, WordPress, Shopify, or Webflow</p>
                  </div>
                </div>

                <div className="pt-4">
                  <Tabs defaultValue="html" onValueChange={setWidgetTab} className="w-full">
                    <TabsList className="w-full grid grid-cols-2 bg-muted p-1 rounded-lg">
                      <TabsTrigger value="html" className="text-xs font-bold py-1.5 data-[state=active]:bg-card shadow-2xs">
                        HTML / JS Script
                      </TabsTrigger>
                      <TabsTrigger value="wordpress" className="text-xs font-bold py-1.5 data-[state=active]:bg-card shadow-2xs">
                        WordPress Plugin
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="html" className="space-y-4 pt-4">
                      <div className="relative">
                        <pre className="bg-muted/80 p-4 rounded-xl text-xs font-mono border border-border overflow-x-auto text-foreground leading-relaxed">
                          <code>{widgetCode}</code>
                        </pre>
                        <Button
                          size="sm"
                          variant="outline"
                          className="absolute top-2.5 right-2.5 h-8 text-xs font-bold bg-card border-border shadow-xs"
                          onClick={handleCopyCode}
                        >
                          {copied ? (
                            <>
                              <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="mr-1.5 h-3.5 w-3.5 text-primary" /> Copy Code
                            </>
                          )}
                        </Button>
                      </div>

                       <div className="space-y-2 p-3.5 rounded-lg bg-muted/30 border border-border text-xs">
                         <h4 className="font-bold text-foreground">Installation Steps:</h4>
                         <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground">
                           <li>Click <strong>"Copy Code"</strong> above.</li>
                           <li>Open your website's main HTML template or layout file.</li>
                           <li>Paste the snippet <strong>just before the closing <code className="text-primary font-mono">&lt;/body&gt;</code> tag</strong> — this is the safest spot so the chatbot loads after your page content.</li>
                           <li>Save and publish/upload the file.</li>
                         </ol>
                         <div className="mt-2 p-2.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800">
                           <strong>Platform notes:</strong>
                           <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px]">
                             <li><strong>WordPress:</strong> Use the plugin ZIP (tab above) or paste into <code className="font-mono">footer.php</code> before <code className="font-mono">&lt;/body&gt;</code>.</li>
                             <li><strong>Shopify:</strong> Online Store → Themes → Edit code → paste in <code className="font-mono">theme.liquid</code> before <code className="font-mono">&lt;/body&gt;</code>.</li>
                             <li><strong>Webflow:</strong> Site Settings → Custom Code → paste in Footer code.</li>
                             <li><strong>React / Next.js / Vue:</strong> Paste into your root <code className="font-mono">index.html</code> or use <code className="font-mono">next/script</code> in your root layout.</li>
                           </ul>
                         </div>
                       </div>
                    </TabsContent>

                    <TabsContent value="wordpress" className="space-y-4 pt-4">
                      <div className="p-4 bg-muted/40 rounded-xl border border-border space-y-3">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Download the pre-configured WordPress plugin ZIP package with your Chatbot ID pre-filled.
                        </p>
                        <Button
                          onClick={async () => {
                            try {
                              const token = localStorage.getItem("token");
                              const response = await fetch(`/api/chatbots/${chatbotId}/wordpress-plugin`, {
                                headers: { Authorization: `Bearer ${token}` },
                              });

                              if (!response.ok) throw new Error("Failed to download plugin");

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
                              alert("Failed to download plugin");
                            }
                          }}
                          className="w-full bg-primary hover:bg-primary/90 text-xs font-bold h-9"
                        >
                          <Download className="mr-1.5 h-4 w-4" /> Download WordPress Plugin ZIP
                        </Button>
                      </div>

                      <div className="space-y-2 p-3.5 rounded-lg bg-muted/30 border border-border text-xs">
                        <h4 className="font-bold text-foreground">WordPress Setup Steps:</h4>
                        <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                          <li>Download the plugin ZIP file above.</li>
                          <li>Go to WordPress Admin → Plugins → Add New.</li>
                          <li>Click "Upload Plugin" and select the ZIP file.</li>
                          <li>Click "Activate Plugin" to complete setup.</li>
                        </ol>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </div>

            {/* CARD 2: STORE API CONNECTOR */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-foreground">E-Commerce & REST API Connector</h3>
                    <p className="text-xs text-muted-foreground">Connect catalog & order lookup APIs</p>
                  </div>
                </div>

                <div className="pt-4 space-y-4">
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/40">
                    <div className="space-y-0.5">
                      <Label htmlFor="storeConnectorEnabled" className="cursor-pointer text-xs font-bold text-foreground">
                        Enable REST Store API Integration
                      </Label>
                      <p className="text-[11px] text-muted-foreground">Allow chatbot to query store API for orders and catalog search</p>
                    </div>
                    <Switch
                      id="storeConnectorEnabled"
                      checked={!!chatbot.storeConnectorEnabled}
                      onCheckedChange={(checked) =>
                        setChatbot((prev: any) => ({
                          ...prev,
                          storeConnectorEnabled: checked,
                        }))
                      }
                    />
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    When enabled, the chatbot queries your store API for live order tracking, catalog searches, and stock availability.
                  </p>

                  {chatbot.storeConnectorEnabled && (
                    <div className="space-y-3 pt-2">
                      <div>
                        <Label htmlFor="storeBaseUrl" className="text-xs font-bold mb-1 block">Store Base URL</Label>
                        <Input
                          id="storeBaseUrl"
                          type="url"
                          placeholder="https://your-store.example.com"
                          value={chatbot.storeBaseUrl || ""}
                          onChange={(e) => setChatbot({ ...chatbot, storeBaseUrl: e.target.value })}
                          className="text-xs"
                        />
                      </div>

                      <div>
                        <Label htmlFor="storeApiUsername" className="text-xs font-bold mb-1 block">API Username</Label>
                        <Input
                          id="storeApiUsername"
                          type="text"
                          placeholder="api-user"
                          value={chatbot.storeApiUsername || ""}
                          onChange={(e) => setChatbot({ ...chatbot, storeApiUsername: e.target.value })}
                          className="text-xs"
                        />
                      </div>

                      <div>
                        <Label htmlFor="storeApiPassword" className="text-xs font-bold mb-1 block">API Password / Key Token</Label>
                        <PasswordInput
                          id="storeApiPassword"
                          placeholder="••••••••"
                          value={chatbot.storeApiPassword || ""}
                          onChange={(e) => setChatbot({ ...chatbot, storeApiPassword: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button onClick={handleSave} disabled={saving} className="bg-primary hover:bg-primary/90 text-xs font-bold h-9">
                  <Save className="mr-1.5 h-4 w-4" />
                  {saving ? "Saving..." : "Save Store Integration"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}