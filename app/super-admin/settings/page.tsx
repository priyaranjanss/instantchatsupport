"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout from "@/components/super-admin-layout";
import { isSuperAdmin } from "@/lib/roles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Upload, Globe, CreditCard, Mail, Phone, MapPin, Search, BarChart3 } from "lucide-react";

interface GeneralSettings {
  siteName: string;
  siteDescription?: string | null;
  keywords?: string | null;
  googleAnalyticsId?: string | null;
  logoUrl: string | null;
  copyright: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactAddress?: string | null;
  contactWebsite?: string | null;
  appBaseUrl?: string | null;
  subscriptionPlans?: {
    STARTER?: {
      price: number;
      features: string[];
      stripePriceId?: string;
      name?: string;
      description?: string;
      limits?: {
        maxChatbots?: number;
        maxConversationsPerMonth?: number;
        maxMessagesPerConversation?: number;
        maxAiResponsesPerMonth?: number;
        maxLeadsPerMonth?: number;
      };
    };
    PROFESSIONAL?: {
      price: number;
      features: string[];
      stripePriceId?: string;
      name?: string;
      description?: string;
      limits?: {
        maxChatbots?: number;
        maxConversationsPerMonth?: number;
        maxMessagesPerConversation?: number;
        maxAiResponsesPerMonth?: number;
        maxLeadsPerMonth?: number;
      };
    };
    ENTERPRISE?: {
      price: number;
      features: string[];
      stripePriceId?: string;
      name?: string;
      description?: string;
      limits?: {
        maxChatbots?: number;
        maxConversationsPerMonth?: number;
        maxMessagesPerConversation?: number;
        maxAiResponsesPerMonth?: number;
        maxLeadsPerMonth?: number;
      };
    };
  };
  trialEnabled?: boolean;
  trialDays?: number;
  trialReminderDays?: number;
  trialReminderEnabled?: boolean;
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<GeneralSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch settings immediately on mount (before paint)
  useLayoutEffect(() => {
    const fetchSettings = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        if (!isSuperAdmin(payload.role)) {
          router.push("/dashboard");
          return;
        }
      } catch (error) {
        router.push("/login");
        return;
      }

      // Fetch settings immediately
      try {
        const response = await fetch("/api/super-admin/settings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });

        if (response.ok) {
          const data = await response.json();
          setSettings({
            siteName: data.siteName || "",
            siteDescription: data.siteDescription || null,
            keywords: data.keywords || null,
            googleAnalyticsId: data.googleAnalyticsId || null,
            logoUrl: data.logoUrl || null,
            copyright: data.copyright || null,
            contactEmail: data.contactEmail || null,
            contactPhone: data.contactPhone || null,
            contactAddress: data.contactAddress || null,
            contactWebsite: data.contactWebsite || null,
            appBaseUrl: data.appBaseUrl || null,
            subscriptionPlans: data.subscriptionPlans ? {
              STARTER: {
                ...data.subscriptionPlans.STARTER,
                limits: data.subscriptionPlans.STARTER?.limits || { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 }
              },
              PROFESSIONAL: {
                ...data.subscriptionPlans.PROFESSIONAL,
                limits: data.subscriptionPlans.PROFESSIONAL?.limits || { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 }
              },
              ENTERPRISE: {
                ...data.subscriptionPlans.ENTERPRISE,
                limits: data.subscriptionPlans.ENTERPRISE?.limits || { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 }
              },
            } : {
              STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], stripePriceId: "", name: "Starter", description: "Great for small businesses", limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
              PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], stripePriceId: "", name: "Professional", description: "For growing teams", limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
              ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], stripePriceId: "", name: "Enterprise", description: "For large organizations", limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
            },
            trialEnabled: data.trialEnabled ?? true,
            trialDays: data.trialDays ?? 14,
            trialReminderDays: data.trialReminderDays ?? 3,
            trialReminderEnabled: data.trialReminderEnabled ?? true,
          });
        } else {
          // If no settings exist, create default
          setSettings({
            siteName: "ChatFlow",
            siteDescription: null,
            keywords: null,
            googleAnalyticsId: null,
            logoUrl: null,
            copyright: null,
            contactEmail: null,
            contactPhone: null,
            contactAddress: null,
            contactWebsite: null,
            appBaseUrl: null,
            subscriptionPlans: {
              STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], stripePriceId: "", name: "Starter", description: "Great for small businesses", limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
              PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], stripePriceId: "", name: "Professional", description: "For growing teams", limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
              ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], stripePriceId: "", name: "Enterprise", description: "For large organizations", limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
            },
          });
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
        // Set default on error
        setSettings({
          siteName: "ChatFlow",
          siteDescription: null,
          keywords: null,
          googleAnalyticsId: null,
          logoUrl: null,
          copyright: null,
          contactEmail: null,
          contactPhone: null,
          contactAddress: null,
          contactWebsite: null,
          subscriptionPlans: {
            STARTER: { price: 29, features: ["Advanced AI", "Live Support", "Basic Reports"], limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 } },
            PROFESSIONAL: { price: 79, features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 } },
            ENTERPRISE: { price: 199, features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 } },
          },
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [router]);

  const handleSave = async () => {
    if (!settings || !settings.siteName?.trim()) {
      alert("Site Name is required");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Authentication required. Please log in again.");
        router.push("/login");
        return;
      }

      const response = await fetch("/api/super-admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          siteName: settings?.siteName.trim() || "",
          siteDescription: settings?.siteDescription?.trim() || null,
          keywords: settings?.keywords?.trim() || null,
          googleAnalyticsId: settings?.googleAnalyticsId?.trim() || null,
          logoUrl: settings?.logoUrl?.trim() || null,
          copyright: settings?.copyright?.trim() || null,
          contactEmail: settings.contactEmail?.trim() || null,
          contactPhone: settings.contactPhone?.trim() || null,
          contactAddress: settings.contactAddress?.trim() || null,
          contactWebsite: settings.contactWebsite?.trim() || null,
          appBaseUrl: settings.appBaseUrl?.trim() || null,
          subscriptionPlans: settings?.subscriptionPlans || null,
          trialEnabled: settings?.trialEnabled,
          trialDays: settings?.trialDays,
          trialReminderDays: settings?.trialReminderDays,
          trialReminderEnabled: settings?.trialReminderEnabled,
        }),
      });

      if (response.ok) {
        alert("Settings saved successfully!");
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to save settings");
      }
    } catch (error: any) {
      console.error("Error saving settings:", error);
      alert("Error saving settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Authentication required. Please log in again.");
        router.push("/login");
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('uploadType', 'logo'); // Logo upload type

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!uploadRes.ok) {
        const errorData = await uploadRes.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const uploadData = await uploadRes.json();
      if (settings) {
        setSettings({ ...settings, logoUrl: uploadData.url });
      }
      alert("Logo uploaded successfully!");
    } catch (error: any) {
      alert(error.message || "Failed to upload logo");
    }
  };

  if (loading || !settings) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </SuperAdminLayout>
    );
  }

  const updatePlanPrice = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", price: number) => {
    if (!settings?.subscriptionPlans) return;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          price: price,
        },
      },
    });
  };

  const updatePlanStripePriceId = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", stripePriceId: string) => {
    if (!settings?.subscriptionPlans) return;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          stripePriceId: stripePriceId,
        },
      },
    });
  };

  const updatePlanName = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", name: string) => {
    if (!settings?.subscriptionPlans) return;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          name: name,
        },
      },
    });
  };

  const updatePlanDescription = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", description: string) => {
    if (!settings?.subscriptionPlans) return;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          description: description,
        },
      },
    });
  };

  const updatePlanFeature = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", index: number, feature: string) => {
    if (!settings?.subscriptionPlans) return;
    const features = [...(settings.subscriptionPlans[plan]?.features || [])];
    features[index] = feature;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          features: features,
        },
      },
    });
  };

  const addPlanFeature = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE") => {
    if (!settings?.subscriptionPlans) return;
    const features = [...(settings.subscriptionPlans[plan]?.features || []), ""];
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          features: features,
        },
      },
    });
  };

  const removePlanFeature = (plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE", index: number) => {
    if (!settings?.subscriptionPlans) return;
    const features = [...(settings.subscriptionPlans[plan]?.features || [])];
    features.splice(index, 1);
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          features: features,
        },
      },
    });
  };

  const updatePlanLimit = (
    plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE",
    limitType: "maxChatbots" | "maxConversationsPerMonth" | "maxMessagesPerConversation" | "maxAiResponsesPerMonth" | "maxLeadsPerMonth",
    value: number
  ) => {
    if (!settings?.subscriptionPlans) return;
    setSettings({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: {
          ...settings.subscriptionPlans[plan],
          limits: {
            ...settings.subscriptionPlans[plan]?.limits,
            [limitType]: value === -1 ? -1 : (value < 0 ? 0 : value),
          },
        },
      },
    });
  };

  return (
    <SuperAdminLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Admin Settings
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
              Manage your site's configuration, content, and subscriptions
            </p>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !settings?.siteName?.trim()}
            className="font-medium whitespace-nowrap self-start sm:self-auto"
          >
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          {/* Tabs with horizontal scroll on mobile */}
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList className="inline-flex w-auto sm:grid sm:w-full sm:grid-cols-5">
              <TabsTrigger value="general" className="whitespace-nowrap text-xs sm:text-sm">
                <Globe className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                General
              </TabsTrigger>
              <TabsTrigger value="seo" className="whitespace-nowrap text-xs sm:text-sm">
                <Search className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                SEO
              </TabsTrigger>
              <TabsTrigger value="contact" className="whitespace-nowrap text-xs sm:text-sm">
                <Mail className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                Contact
              </TabsTrigger>
              <TabsTrigger value="subscriptions" className="whitespace-nowrap text-xs sm:text-sm">
                <CreditCard className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                Subscriptions
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general" className="space-y-4 sm:space-y-6">
            <Card className="border-2 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 flex-shrink-0">
                    <Globe className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl lg:text-2xl">General Settings</CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                      Configure your site's basic information
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                {/* Site Name */}
                <div className="space-y-2">
                  <Label htmlFor="siteName" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    Site Name
                    <span className="text-red-500 text-xs sm:text-sm">*</span>
                  </Label>
                  <Input
                    id="siteName"
                    value={settings.siteName || ""}
                    onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                    placeholder="ChatFlow"
                    required
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    This name will be displayed on your site
                  </p>
                </div>

                {/* Logo */}
                <div className="space-y-2 sm:space-y-3 p-3 sm:p-4 border-2 rounded-lg bg-muted/30">
                  <Label htmlFor="logoUrl" className="text-sm sm:text-base font-semibold">
                    Site Logo
                  </Label>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                    <Input
                      id="logoUrl"
                      value={settings.logoUrl || ""}
                      onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                      placeholder="/logo.png or https://..."
                      className="flex-1 h-10 sm:h-11 text-sm sm:text-base"
                    />
                    <Button
                      variant="outline"
                      type="button"
                      className="shrink-0 w-full sm:w-auto"
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'image/*';
                        input.onchange = async (e: any) => {
                          const file = e.target.files[0];
                          if (file) {
                            await handleLogoUpload(file);
                          }
                        };
                        input.click();
                      }}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </div>
                  {settings.logoUrl && (
                    <div className="mt-3 p-3 bg-background border rounded-lg">
                      <p className="text-xs text-muted-foreground mb-2">Preview:</p>
                      <img
                        src={settings.logoUrl}
                        alt="Logo preview"
                        className="h-12 w-auto max-w-[200px] object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Enter logo URL (relative path or full URL)
                  </p>
                </div>

                {/* Copyright */}
                <div className="space-y-2">
                  <Label htmlFor="copyright" className="text-sm sm:text-base font-semibold">
                    Copyright Text
                  </Label>
                  <Input
                    id="copyright"
                    value={settings.copyright || ""}
                    onChange={(e) => setSettings({ ...settings, copyright: e.target.value })}
                    placeholder="© 2024 ChatFlow. All rights reserved."
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    Copyright text that will appear at the bottom of your site
                  </p>
                </div>

                {/* Footer Text */}
                <div className="space-y-2">
                  <Label htmlFor="footerText" className="text-sm sm:text-base font-semibold">
                    Footer Text
                  </Label>
                  <textarea
                    id="footerText"
                    value={settings.copyright || ""}
                    onChange={(e) => setSettings({ ...settings, copyright: e.target.value })}
                    placeholder="Additional text to appear in footer..."
                    className="w-full min-h-[80px] sm:min-h-[100px] p-2.5 sm:p-3 border rounded-md text-sm sm:text-base resize-y"
                  />
                  <p className="text-xs text-muted-foreground">
                    Additional text to be displayed in footer (optional)
                  </p>
                </div>
              </CardContent>
            </Card>

          </TabsContent>

          <TabsContent value="contact" className="space-y-4 sm:space-y-6">
            {/* Contact Information */}
            <Card className="border-2 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 flex-shrink-0">
                    <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl lg:text-2xl">Contact Information</CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                      Configure your contact details
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    Email Address
                  </Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={settings.contactEmail || ""}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                    placeholder="contact@example.com"
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhone" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Phone Number
                  </Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={settings.contactPhone || ""}
                    onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactAddress" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Address
                  </Label>
                  <textarea
                    id="contactAddress"
                    value={settings.contactAddress || ""}
                    onChange={(e) => setSettings({ ...settings, contactAddress: e.target.value })}
                    placeholder="123 Main St, City, State 12345"
                    className="w-full min-h-[80px] sm:min-h-[100px] p-2.5 sm:p-3 border rounded-md text-sm sm:text-base resize-y"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="appBaseUrl" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Application Base URL
                  </Label>
                  <Input
                    id="appBaseUrl"
                    type="url"
                    value={settings.appBaseUrl || ""}
                    onChange={(e) => setSettings({ ...settings, appBaseUrl: e.target.value })}
                    placeholder="https://your-app.com"
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    Base URL for your application (used in WordPress plugin, API endpoints, etc.). Example: https://app.chatflow.com
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="seo" className="space-y-4 sm:space-y-6">
            {/* SEO Settings */}
            <Card className="border-2 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 flex-shrink-0">
                    <Search className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl lg:text-2xl">SEO Settings</CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                      Optimize your site for search engines
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="siteDescription" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    Meta Description
                  </Label>
                  <textarea
                    id="siteDescription"
                    value={settings.siteDescription || ""}
                    onChange={(e) => setSettings({ ...settings, siteDescription: e.target.value })}
                    placeholder="A brief description of your site (150-160 characters recommended)"
                    className="w-full min-h-[80px] sm:min-h-[100px] p-2.5 sm:p-3 border rounded-md text-sm sm:text-base resize-y"
                    maxLength={160}
                  />
                  <p className="text-xs text-muted-foreground">
                    This description appears in search engine results. Recommended length: 150-160 characters.
                    <span className="ml-2 font-medium">
                      {settings.siteDescription?.length || 0}/160
                    </span>
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keywords" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    Keywords
                  </Label>
                  <Input
                    id="keywords"
                    type="text"
                    value={settings.keywords || ""}
                    onChange={(e) => setSettings({ ...settings, keywords: e.target.value })}
                    placeholder="keyword1, keyword2, keyword3"
                    className="h-10 sm:h-11 text-sm sm:text-base"
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated keywords for SEO. Example: chatbot, customer support, AI assistant
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="googleAnalyticsId" className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Google Analytics ID
                  </Label>
                  <Input
                    id="googleAnalyticsId"
                    type="text"
                    value={settings.googleAnalyticsId || ""}
                    onChange={(e) => setSettings({ ...settings, googleAnalyticsId: e.target.value })}
                    placeholder="G-XXXXXXXXXX or UA-XXXXXXXXX-X"
                    className="h-11 text-base font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Your Google Analytics tracking ID (e.g., G-XXXXXXXXXX for GA4 or UA-XXXXXXXXX-X for Universal Analytics)
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriptions" className="space-y-4 sm:space-y-6">
            <Card className="border-2 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 flex-shrink-0">
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl lg:text-2xl">Subscription Plans & Pricing</CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                      Configure subscription plan prices and features
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 space-y-6 sm:space-y-8">
                {/* Trial Settings Card */}
                <div className="p-4 sm:p-6 border-2 border-primary/20 rounded-lg space-y-4 bg-background bg-brand-mesh">
                  <div className="flex items-center justify-between border-b border-primary/20 pb-3 sm:pb-4">
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-foreground">Free Trial Configuration</h3>
                      <p className="text-xs sm:text-sm text-primary mt-0.5 sm:mt-1">
                        Configure trial duration and reminder settings for all new subscriptions
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Trial Enabled */}
                    <div className="space-y-2">
                      <Label htmlFor="trial-enabled" className="text-sm font-semibold flex items-center gap-2">
                        Enable Free Trial
                      </Label>
                      <div className="flex items-center gap-3 p-3 bg-white rounded border">
                        <input
                          id="trial-enabled"
                          type="checkbox"
                          checked={settings?.trialEnabled ?? true}
                          onChange={(e) => setSettings({ ...settings!, trialEnabled: e.target.checked })}
                          className="w-4 h-4"
                        />
                        <span className="text-sm">
                          {settings?.trialEnabled ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Allow new users to start with a free trial period
                      </p>
                    </div>

                    {/* Trial Days */}
                    <div className="space-y-2">
                      <Label htmlFor="trial-days" className="text-sm font-semibold">
                        Trial Duration (Days)
                      </Label>
                      <Input
                        id="trial-days"
                        type="number"
                        min="1"
                        max="90"
                        value={settings?.trialDays ?? 14}
                        onChange={(e) => setSettings({ ...settings!, trialDays: parseInt(e.target.value) || 14 })}
                        className="h-10"
                        disabled={!settings?.trialEnabled}
                      />
                      <p className="text-xs text-muted-foreground">
                        Number of days for free trial (1-90)
                      </p>
                    </div>

                    {/* Reminder Enabled */}
                    <div className="space-y-2">
                      <Label htmlFor="reminder-enabled" className="text-sm font-semibold flex items-center gap-2">
                        Trial Reminder Emails
                      </Label>
                      <div className="flex items-center gap-3 p-3 bg-white rounded border">
                        <input
                          id="reminder-enabled"
                          type="checkbox"
                          checked={settings?.trialReminderEnabled ?? true}
                          onChange={(e) => setSettings({ ...settings!, trialReminderEnabled: e.target.checked })}
                          className="w-4 h-4"
                          disabled={!settings?.trialEnabled}
                        />
                        <span className="text-sm">
                          {settings?.trialReminderEnabled ? "Enabled" : "Disabled"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Send reminder emails before trial ends
                      </p>
                    </div>

                    {/* Reminder Days */}
                    <div className="space-y-2">
                      <Label htmlFor="reminder-days" className="text-sm font-semibold">
                        Reminder Timing (Days)
                      </Label>
                      <Input
                        id="reminder-days"
                        type="number"
                        min="1"
                        max={(settings?.trialDays ?? 14) - 1}
                        value={settings?.trialReminderDays ?? 3}
                        onChange={(e) => setSettings({ ...settings!, trialReminderDays: parseInt(e.target.value) || 3 })}
                        className="h-10"
                        disabled={!settings?.trialEnabled || !settings?.trialReminderEnabled}
                      />
                      <p className="text-xs text-muted-foreground">
                        Send reminder X days before trial ends
                      </p>
                    </div>
                  </div>

                  {/* Current Config Preview */}
                  <div className="bg-blue-100 border border-blue-300 rounded-lg p-4 mt-4">
                    <h4 className="font-semibold text-sm text-blue-900 mb-2">Current Configuration:</h4>
                    <ul className="space-y-1 text-sm text-blue-800">
                      <li>
                        ✓ Trial Period: <strong>{settings?.trialDays ?? 14} days</strong>
                        {!settings?.trialEnabled && " (Disabled)"}
                      </li>
                      <li>
                        ✓ Reminder Email: {settings?.trialReminderEnabled ? (
                          <strong>{settings?.trialReminderDays ?? 3} days before trial ends</strong>
                        ) : (
                          "Disabled"
                        )}
                      </li>
                      <li>
                        ✓ After trial: Users are charged for selected plan
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Plan Configurations */}
                {(["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).map((plan) => (
                  <div key={plan} className="p-4 sm:p-6 border-2 rounded-lg space-y-4 sm:space-y-6 bg-gradient-to-br from-background to-muted/20">
                    <div className="flex items-center justify-between border-b pb-3 sm:pb-4">
                      <div>
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-bold">{plan} Plan</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                          Configure pricing, features, and Stripe integration for {plan} plan
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-name`} className="text-sm sm:text-base font-semibold">
                            Plan Name
                          </Label>
                          <Input
                            id={`${plan}-name`}
                            type="text"
                            value={settings?.subscriptionPlans?.[plan]?.name || plan}
                            onChange={(e) => updatePlanName(plan, e.target.value)}
                            placeholder={plan}
                            className="h-10 sm:h-11 text-sm sm:text-base"
                          />
                          <p className="text-xs text-muted-foreground">
                            Display name for this plan
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-description`} className="text-sm sm:text-base font-semibold">
                            Plan Description
                          </Label>
                          <Input
                            id={`${plan}-description`}
                            type="text"
                            value={settings?.subscriptionPlans?.[plan]?.description || ""}
                            onChange={(e) => updatePlanDescription(plan, e.target.value)}
                            placeholder="Brief description of this plan"
                            className="h-10 sm:h-11 text-sm sm:text-base"
                          />
                          <p className="text-xs text-muted-foreground">
                            Short description shown to users
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-price`} className="text-sm sm:text-base font-semibold">
                            Monthly Price (USD)
                          </Label>
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-semibold">$</span>
                            <Input
                              id={`${plan}-price`}
                              type="number"
                              step="0.01"
                              min="0"
                              value={settings?.subscriptionPlans?.[plan]?.price || 0}
                              onChange={(e) => updatePlanPrice(plan, parseFloat(e.target.value) || 0)}
                              className="h-10 sm:h-11 text-sm sm:text-base"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Monthly subscription price in USD
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-stripe-price-id`} className="text-sm sm:text-base font-semibold">
                            Stripe Price ID
                          </Label>
                          <Input
                            id={`${plan}-stripe-price-id`}
                            type="text"
                            value={settings?.subscriptionPlans?.[plan]?.stripePriceId || ""}
                            onChange={(e) => updatePlanStripePriceId(plan, e.target.value)}
                            placeholder="price_xxxxx"
                            className="h-11 text-base font-mono"
                          />
                          <p className="text-xs text-muted-foreground">
                            Stripe Price ID from your Stripe dashboard (e.g., price_1SMwhVRQaURCYhnIHfj20Uli)
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-sm sm:text-base font-semibold">Features</Label>
                      <div className="space-y-2">
                        {(settings?.subscriptionPlans?.[plan]?.features || []).map((feature, index) => (
                          <div key={index} className="flex gap-2">
                            <Input
                              value={feature}
                              onChange={(e) => updatePlanFeature(plan, index, e.target.value)}
                              placeholder="Enter feature description"
                              className="h-10"
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => removePlanFeature(plan, index)}
                              className="shrink-0"
                            >
                              ×
                            </Button>
                          </div>
                        ))}
                        <Button
                          variant="outline"
                          onClick={() => addPlanFeature(plan)}
                          className="w-full"
                        >
                          + Add Feature
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                      <div>
                        <Label className="text-sm sm:text-base font-semibold">Plan Limits</Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Set usage limits for this plan. Use -1 for unlimited.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-max-chatbots`} className="text-sm font-semibold">
                            Max Chatbots
                          </Label>
                          <Input
                            id={`${plan}-max-chatbots`}
                            type="number"
                            min="-1"
                            value={settings?.subscriptionPlans?.[plan]?.limits?.maxChatbots ?? (plan === "STARTER" ? 3 : plan === "PROFESSIONAL" ? 10 : -1)}
                            onChange={(e) => updatePlanLimit(plan, "maxChatbots", parseInt(e.target.value) || -1)}
                            placeholder="-1 for unlimited"
                            className="h-10"
                          />
                          <p className="text-xs text-muted-foreground">
                            Maximum number of chatbots allowed
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-max-conversations`} className="text-sm font-semibold">
                            Max Conversations/Month
                          </Label>
                          <Input
                            id={`${plan}-max-conversations`}
                            type="number"
                            min="-1"
                            value={settings?.subscriptionPlans?.[plan]?.limits?.maxConversationsPerMonth ?? (plan === "STARTER" ? 500 : plan === "PROFESSIONAL" ? 2000 : -1)}
                            onChange={(e) => updatePlanLimit(plan, "maxConversationsPerMonth", parseInt(e.target.value) || -1)}
                            placeholder="-1 for unlimited"
                            className="h-10"
                          />
                          <p className="text-xs text-muted-foreground">
                            Monthly conversation limit
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-max-messages`} className="text-sm font-semibold">
                            Max Messages/Conversation
                          </Label>
                          <Input
                            id={`${plan}-max-messages`}
                            type="number"
                            min="-1"
                            value={settings?.subscriptionPlans?.[plan]?.limits?.maxMessagesPerConversation ?? (plan === "STARTER" ? 500 : plan === "PROFESSIONAL" ? 1000 : -1)}
                            onChange={(e) => updatePlanLimit(plan, "maxMessagesPerConversation", parseInt(e.target.value) || -1)}
                            placeholder="-1 for unlimited"
                            className="h-10"
                          />
                          <p className="text-xs text-muted-foreground">
                            Maximum messages per conversation
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-max-ai-responses`} className="text-sm font-semibold">
                            Max AI Responses/Month
                          </Label>
                          <Input
                            id={`${plan}-max-ai-responses`}
                            type="number"
                            min="-1"
                            value={(settings?.subscriptionPlans?.[plan]?.limits as any)?.maxAiResponsesPerMonth ?? (plan === "STARTER" ? 2000 : plan === "PROFESSIONAL" ? 10000 : -1)}
                            onChange={(e) => updatePlanLimit(plan, "maxAiResponsesPerMonth", parseInt(e.target.value) || -1)}
                            placeholder="-1 for unlimited"
                            className="h-10"
                          />
                          <p className="text-xs text-muted-foreground">
                            Monthly AI response limit
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`${plan}-max-leads`} className="text-sm font-semibold">
                            Max Leads/Month
                          </Label>
                          <Input
                            id={`${plan}-max-leads`}
                            type="number"
                            min="-1"
                            value={(settings?.subscriptionPlans?.[plan]?.limits as any)?.maxLeadsPerMonth ?? (plan === "STARTER" ? 250 : plan === "PROFESSIONAL" ? 1000 : -1)}
                            onChange={(e) => updatePlanLimit(plan, "maxLeadsPerMonth", parseInt(e.target.value) || -1)}
                            placeholder="-1 for unlimited"
                            className="h-10"
                          />
                          <p className="text-xs text-muted-foreground">
                            Monthly lead limit
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </SuperAdminLayout>
  );
}

