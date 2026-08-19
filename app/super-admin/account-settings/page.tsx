"use client";

import { useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { authHeaders, getClientAuthPayload } from "@/lib/client-auth";
import { isSuperAdmin } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Save, Lock } from "lucide-react";

type Profile = {
  name: string;
  email: string;
  isDemoAccount: boolean;
};

export default function SuperAdminAccountSettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({ name: "", email: "", isDemoAccount: false });
  const [passwords, setPasswords] = useState({ current: "", new: "", confirm: "" });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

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
        const profileRes = await fetch("/api/user/profile", {
          headers: authHeaders(),
          cache: "no-store",
        });

        if (profileRes.ok) {
          const data = await profileRes.json();
          setProfile({
            name: data.name || "",
            email: data.email || "",
            isDemoAccount: !!data.isDemoAccount,
          });
        }
      } catch (error) {
        console.error("Error loading profile:", error);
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

  if (loading) {
    return (
      <SuperAdminLayout
        title="Account Settings"
        description="Manage your profile and security"
      >
        <SuperAdminPageBody>
          <div className="flex h-64 items-center justify-center text-muted-foreground">Loading...</div>
        </SuperAdminPageBody>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout
      title="Account Settings"
      description="Manage your profile and security"
    >
      <SuperAdminPageBody>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-lg font-bold text-brand-blue">
              {(profile.name || profile.email || "S").charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-sm font-semibold tracking-tight">Account Profile</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Manage your name, email, and password
              </p>
            </div>
          </div>
          {profile.isDemoAccount && (
            <span className="inline-flex w-fit items-center rounded-md border border-brand-blue/20 bg-brand-blue/5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-blue">
              Demo · Read only
            </span>
          )}
        </div>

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
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}



