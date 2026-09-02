"use client";

import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import SubscriptionPlansEditor from "@/components/super-admin/subscription-plans-editor";
import { authHeaders, getClientAuthPayload } from "@/lib/client-auth";
import { isSuperAdmin } from "@/lib/roles";
import {
  mapEditableSiteSettings,
  serializeEditableSiteSettings,
  type EditableSiteSettings,
} from "@/lib/site-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Globe, CreditCard, Mail } from "lucide-react";

export default function SuperAdminSettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("contact");
  const [siteSettings, setSiteSettings] = useState<EditableSiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSite, setSavingSite] = useState(false);

  useLayoutEffect(() => {
    const payload = getClientAuthPayload();
    if (!payload) {
        router.push("/login");
        return;
      }
        if (!isSuperAdmin(payload.role)) {
          router.push("/dashboard");
        return;
      }

    const load = async () => {
      try {
        const settingsRes = await fetch("/api/super-admin/settings", {
          headers: authHeaders(),
          cache: "no-store",
        });

        setSiteSettings(
          settingsRes.ok
            ? mapEditableSiteSettings(await settingsRes.json())
            : mapEditableSiteSettings(null)
        );
      } catch (error) {
        console.error("Error loading settings:", error);
        setSiteSettings(mapEditableSiteSettings(null));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [router]);

  const handleSaveSiteSettings = async () => {
    if (!siteSettings) return;

    setSavingSite(true);
    try {
      const response = await fetch("/api/super-admin/settings", {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(serializeEditableSiteSettings(siteSettings)),
      });

      if (response.ok) {
        alert("Settings saved successfully!");
        return;
      }

      const errorData = await response.json();
      alert(errorData.error || "Failed to save settings");
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Error saving settings. Please try again.");
    } finally {
      setSavingSite(false);
    }
  };

  if (loading || !siteSettings) {
    return (
      <SuperAdminLayout
        title="Settings"
        description="Manage site contact details and subscription plans"
      >
        <SuperAdminPageBody>
          <div className="flex h-64 items-center justify-center text-muted-foreground">Loading...</div>
        </SuperAdminPageBody>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout
      title="Settings"
      description="Manage site contact details and subscription plans"
      actions={
        <Button
          onClick={handleSaveSiteSettings}
          disabled={savingSite}
          className="whitespace-nowrap font-medium"
        >
          <Save className="mr-2 h-4 w-4" />
          {savingSite ? "Saving..." : "Save Changes"}
        </Button>
      }
    >
      <SuperAdminPageBody>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="contact" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <Mail className="mr-2 h-4 w-4" />
              Contact
            </TabsTrigger>
            <TabsTrigger value="subscriptions" className="flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
              <CreditCard className="mr-2 h-4 w-4" />
              Subscriptions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="contact" className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <Mail className="h-4 w-4 text-primary" />
                Contact Information
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Public contact details shown on your site
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Email Address</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={siteSettings.contactEmail || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, contactEmail: e.target.value })}
                  placeholder="contact@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPhone">Phone Number</Label>
                <Input
                  id="contactPhone"
                  type="tel"
                  value={siteSettings.contactPhone || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, contactPhone: e.target.value })}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactAddress">Address</Label>
                <textarea
                  id="contactAddress"
                  value={siteSettings.contactAddress || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, contactAddress: e.target.value })}
                  placeholder="123 Main St, City, State 12345"
                  className="min-h-[80px] w-full resize-y rounded-md border p-3 text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="appBaseUrl" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Application Base URL
                </Label>
                <Input
                  id="appBaseUrl"
                  type="url"
                  value={siteSettings.appBaseUrl || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, appBaseUrl: e.target.value })}
                  placeholder="https://your-app.com"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="subscriptions" className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <CreditCard className="h-4 w-4 text-primary" />
                Subscription Plans & Pricing
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Configure subscription plan prices and features
              </p>
            </div>
            <SubscriptionPlansEditor settings={siteSettings} onChange={setSiteSettings} />
          </TabsContent>
        </Tabs>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
