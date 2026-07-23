"use client";

import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout from "@/components/super-admin-layout";
import SubscriptionPlansEditor from "@/components/super-admin/subscription-plans-editor";
import { authHeaders, getClientAuthPayload } from "@/lib/client-auth";
import { isSuperAdmin } from "@/lib/roles";
import {
  mapEditableSiteSettings,
  serializeEditableSiteSettings,
  type EditableSiteSettings,
} from "@/lib/site-settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Globe, CreditCard, Mail, User, Lock } from "lucide-react";

type Profile = {
  name: string;
  email: string;
  isDemoAccount: boolean;
};

export default function SuperAdminSettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("general");
  const [profile, setProfile] = useState<Profile>({ name: "", email: "", isDemoAccount: false });
  const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });
  const [siteSettings, setSiteSettings] = useState<EditableSiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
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
        const [profileRes, settingsRes] = await Promise.all([
          fetch("/api/user/profile", { headers: authHeaders(), cache: "no-store" }),
          fetch("/api/super-admin/settings", { headers: authHeaders(), cache: "no-store" }),
        ]);

        if (profileRes.ok) {
          const data = await profileRes.json();
          setProfile({
            name: data.name || "",
            email: data.email || "",
            isDemoAccount: !!data.isDemoAccount,
          });
        }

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

  const handleSaveProfile = async () => {
    if (profile.isDemoAccount) return;
    if (!profile.name.trim()) {
      alert("Name is required");
      return;
    }
    if (passwords.new && passwords.new !== passwords.confirm) {
      alert("New passwords do not match");
      return;
    }

    setSavingProfile(true);
    try {
      const body: Record<string, string> = {
        name: profile.name.trim(),
        email: profile.email.trim(),
      };
      if (passwords.new) {
        body.currentPassword = passwords.current;
        body.newPassword = passwords.new;
      }

      const response = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "Failed to save profile");
        return;
      }

      if (data.token) localStorage.setItem("token", data.token);
      setProfile({
        name: data.name || "",
        email: data.email || "",
        isDemoAccount: !!data.isDemoAccount,
      });
      setPasswords({ current: "", new: "", confirm: "" });
      alert("Profile saved successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Error saving profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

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
      <SuperAdminLayout>
        <div className="flex h-64 items-center justify-center text-muted-foreground">Loading...</div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-size-page-title bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Super Admin Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">
              Manage your profile, site contact details, and subscription plans
            </p>
          </div>
          {activeTab !== "general" && (
          <Button
              onClick={handleSaveSiteSettings}
              disabled={savingSite}
              className="self-start whitespace-nowrap font-medium sm:self-auto"
          >
            <Save className="mr-2 h-4 w-4" />
              {savingSite ? "Saving..." : "Save Changes"}
          </Button>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="general">
              <User className="mr-2 h-4 w-4" />
                General
              </TabsTrigger>
            <TabsTrigger value="contact">
              <Mail className="mr-2 h-4 w-4" />
                Contact
              </TabsTrigger>
            <TabsTrigger value="subscriptions">
              <CreditCard className="mr-2 h-4 w-4" />
                Subscriptions
              </TabsTrigger>
            </TabsList>

          <TabsContent value="general" className="space-y-4 sm:space-y-6">
            <Card className="overflow-hidden border-gray-200/80 shadow-sm">
              <CardHeader className="border-b border-gray-100 bg-white pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-lg font-bold text-brand-blue">
                      {(profile.name || profile.email || "S").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <CardTitle className="text-lg">Account Profile</CardTitle>
                      <CardDescription className="mt-0.5">
                        Manage your name, email, and password
                      </CardDescription>
                    </div>
                  </div>
                  {profile.isDemoAccount && (
                    <span className="inline-flex w-fit items-center rounded-md border border-brand-blue/20 bg-brand-blue/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-blue">
                      Demo · Read only
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-8 p-5 sm:p-6">
                <section className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Personal information</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Shown in the sidebar and across the admin console
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profile-name">Full Name</Label>
                      <Input
                        id="profile-name"
                        value={profile.name}
                        disabled={profile.isDemoAccount}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        className="h-11"
                      />
                </div>
                <div className="space-y-2">
                      <Label htmlFor="profile-email">Email Address</Label>
                  <Input
                        id="profile-email"
                        type="email"
                        value={profile.email}
                        disabled={profile.isDemoAccount}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className="h-11"
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-4 border-t border-gray-100 pt-6">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <Lock className="h-4 w-4 text-brand-blue" />
                      Security
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {profile.isDemoAccount
                        ? "Password is locked on demo accounts so visitors can always sign in."
                        : "Leave blank to keep your current password."}
                  </p>
                </div>
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current Password</Label>
                    <PasswordInput
                      id="current-password"
                      value={passwords.current}
                      disabled={profile.isDemoAccount}
                      onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                      className="h-11"
                      placeholder={profile.isDemoAccount ? "••••••••" : "Enter current password"}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="new-password">New Password</Label>
                      <PasswordInput
                        id="new-password"
                        value={passwords.new}
                        disabled={profile.isDemoAccount}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        className="h-11"
                        placeholder={profile.isDemoAccount ? "••••••••" : "At least 8 characters"}
                      />
                    </div>
                <div className="space-y-2">
                      <Label htmlFor="confirm-password">Confirm New Password</Label>
                      <PasswordInput
                        id="confirm-password"
                        value={passwords.confirm}
                        disabled={profile.isDemoAccount}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        className="h-11"
                        placeholder={profile.isDemoAccount ? "••••••••" : "Repeat new password"}
                      />
                    </div>
                </div>
                </section>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    {profile.isDemoAccount
                      ? "Editing is disabled while signed in with a demo account."
                      : "Changes apply immediately after saving."}
                  </p>
                  <Button
                    onClick={handleSaveProfile}
                    disabled={savingProfile || profile.isDemoAccount}
                    className="w-full sm:w-auto"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {savingProfile ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contact">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-primary" />
                  Contact Information
                </CardTitle>
                <CardDescription>Public contact details shown on your site</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriptions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  Subscription Plans & Pricing
                </CardTitle>
                <CardDescription>Configure subscription plan prices and features</CardDescription>
              </CardHeader>
              <CardContent>
                <SubscriptionPlansEditor settings={siteSettings} onChange={setSiteSettings} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </SuperAdminLayout>
  );
}
