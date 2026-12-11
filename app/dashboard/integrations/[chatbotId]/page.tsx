"use client";

import { alertDialog } from "@/components/ui/app-dialog";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, Copy, Download } from "lucide-react";
import { trackEvent } from "@/lib/ga";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Field, Panel } from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { getAppUrl } from "@/lib/app-url";

export default function IntegrationsDetailPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [widgetTab, setWidgetTab] = useState<string>("html");

  useEffect(() => {
    fetchChatbot();
  }, []);

  const fetchChatbot = async () => {
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}`);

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

  const [syncSaving, setSyncSaving] = useState(false);
  const toggleSyncNewPages = async (checked: boolean) => {
    setSyncSaving(true);
    setChatbot((prev: any) => ({ ...prev, syncNewPages: checked }));
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncNewPages: checked }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Could not save");
    } catch (error: any) {
      setChatbot((prev: any) => ({ ...prev, syncNewPages: !checked }));
      void alertDialog({ title: "Could not save", description: error.message, tone: "error" });
    } finally {
      setSyncSaving(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...chatbot,
          storeConnectorEnabled: !!chatbot.storeConnectorEnabled,
          storeBaseUrl: chatbot.storeBaseUrl || null,
          storeApiUsername: chatbot.storeApiUsername || null,
          storeApiPassword: chatbot.storeApiPassword || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        void alertDialog({ title: "Couldn't save", description: data.error || "Save failed.", tone: "error" });
        return;
      }
      setChatbot((prev: any) => ({ ...prev, ...data, storeApiPassword: "" }));
      void alertDialog({ title: "Success", description: "Integration settings saved!", tone: "success" });
    } catch (error) {
      console.error("Save error:", error);
      void alertDialog({ title: "Something went wrong", description: "Save failed!", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const testStore = async () => {
    setTesting(true);
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}/store/test`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      void alertDialog({
        title: data.ok ? "Store connected" : "Store not connected",
        description: data.message || data.error || "The store could not be reached.",
        tone: data.ok ? "success" : "error",
      });
    } catch {
      void alertDialog({ title: "Store not connected", description: "The store could not be reached.", tone: "error" });
    } finally {
      setTesting(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(widgetCode);
    trackEvent("widget_installed", { method: "script" });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const baseUrl = getAppUrl();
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
        <DashboardLayout title="Install" backHref="/dashboard/integrations">
          <LoadingSpinner label="Loading…" />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  if (!chatbot && !loading) {
    return null;
  }

  const downloadPlugin = async () => {
    try {
      const response = await fetch(`/api/chatbots/${chatbotId}/wordpress-plugin`);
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
      trackEvent("widget_installed", { method: "wordpress_plugin" });
    } catch (error) {
      console.error("Download error:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to download plugin", tone: "error" });
    }
  };

  const code = "rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground";

  return (
    <PremiumProtection>
      <DashboardLayout
        title={`Install ${chatbot.name}`}
        backHref="/dashboard/integrations"
        description="Add the chat widget to your website and connect your store."
      >
        <Panel title="Website widget" description="Choose how you want to add the chatbot to your site.">
          <Tabs defaultValue="html" onValueChange={setWidgetTab}>
            <TabsList>
              <TabsTrigger value="html">Embed code</TabsTrigger>
              <TabsTrigger value="wordpress">WordPress plugin</TabsTrigger>
            </TabsList>

            <TabsContent value="html" className="space-y-5">
              <div className="relative">
                <pre className="overflow-x-auto rounded-md bg-navy p-4 pr-24 font-mono text-xs leading-5 text-white/90">
                  <code>{widgetCode}</code>
                </pre>
                <Button size="sm" variant="outline-dark" className="absolute right-3 top-3" onClick={handleCopyCode}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm font-medium">Steps</p>
                  <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">1</span>
                      <span>Copy the code above.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">2</span>
                      <span>Open your site&apos;s main layout or HTML template.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">3</span>
                      <span>Paste it just before the closing <code className={code}>&lt;/body&gt;</code> tag.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">4</span>
                      <span>Publish the change. The widget appears on the next page load.</span>
                    </li>
                  </ol>
                </div>
                <div>
                  <p className="text-sm font-medium">Platform notes</p>
                  <ul className="mt-3 divide-y divide-border rounded-lg border border-border text-sm text-muted-foreground [&>li]:px-3 [&>li]:py-2">
                    <li>
                      <span className="text-foreground">Shopify:</span> Themes → Edit code → <code className={code}>theme.liquid</code>
                    </li>
                    <li>
                      <span className="text-foreground">Webflow:</span> Site settings → Custom code → Footer
                    </li>
                    <li>
                      <span className="text-foreground">React / Next.js:</span> root <code className={code}>index.html</code> or{" "}
                      <code className={code}>next/script</code>
                    </li>
                    <li>
                      <span className="text-foreground">WordPress:</span> use the plugin tab instead
                    </li>
                  </ul>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="wordpress" className="space-y-5">
              <p className="text-sm text-muted-foreground">
                A plugin with this chatbot&apos;s ID already filled in. No code editing required.
              </p>
              <Button onClick={downloadPlugin}>
                <Download />
                Download plugin (.zip)
              </Button>
              <ol className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">1</span>
                      <span>In WordPress admin, open Plugins → Add New → Upload Plugin.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">2</span>
                      <span>Select the downloaded ZIP file and install it.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">3</span>
                      <span>Activate the plugin. The widget appears on every page.</span>
                    </li>
              </ol>
              <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                  <label htmlFor="syncNewPages" className="text-sm font-medium">
                    Add new pages when you publish them
                  </label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    With the plugin installed, pages you already added are re-read whenever you update them, and removed
                    when you delete them. Turn this on to also add each new page or product you publish on{" "}
                    {chatbot.websiteUrl ? <strong>{chatbot.websiteUrl}</strong> : "your website (set it in the chatbot settings)"}.
                  </p>
                </div>
                <Switch
                  id="syncNewPages"
                  checked={!!chatbot.syncNewPages}
                  disabled={syncSaving}
                  onCheckedChange={toggleSyncNewPages}
                />
              </div>
            </TabsContent>
          </Tabs>
        </Panel>

        {chatbot.actionsPilot ? (
          <p className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            This chatbot is in the store actions pilot.{" "}
            <a className="font-medium underline underline-offset-2" href={`/dashboard/actions/${chatbotId}`}>
              Set up store actions
            </a>
          </p>
        ) : null}

        <Panel
          title="Store connection"
          description="Read-only. An order is shown only after the visitor gives the order number or checkout email, plus the last 4 phone digits or the delivery PIN."
          actions={
            <Switch
              id="storeConnectorEnabled"
              aria-label="Enable store connection"
              checked={!!chatbot.storeConnectorEnabled}
              onCheckedChange={(checked) => setChatbot((prev: any) => ({ ...prev, storeConnectorEnabled: checked }))}
            />
          }
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={testStore} disabled={testing || saving}>
                {testing ? "Testing…" : "Test connection"}
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          }
        >
          {chatbot.storeConnectorEnabled ? (
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Store URL" htmlFor="storeBaseUrl">
                <Input
                  id="storeBaseUrl"
                  type="url"
                  placeholder="https://store.example.com"
                  value={chatbot.storeBaseUrl || ""}
                  onChange={(e) => setChatbot({ ...chatbot, storeBaseUrl: e.target.value })}
                />
              </Field>
              <Field label="API username" htmlFor="storeApiUsername">
                <Input
                  id="storeApiUsername"
                  value={chatbot.storeApiUsername || ""}
                  onChange={(e) => setChatbot({ ...chatbot, storeApiUsername: e.target.value })}
                  autoComplete="off"
                />
              </Field>
              <Field label="API key" htmlFor="storeApiPassword">
                <PasswordInput
                  id="storeApiPassword"
                  value={chatbot.storeApiPassword || ""}
                  onChange={(e) => setChatbot({ ...chatbot, storeApiPassword: e.target.value })}
                  autoComplete="new-password"
                />
              </Field>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Turn on the switch to add your store credentials.</p>
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
