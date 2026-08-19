"use client";

import { useEffect, useState, Suspense } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Save, Lock, Trash2 } from "lucide-react";

function AccountSettingsContent() {
  const [user, setUser] = useState<any>({
    name: "",
    email: "",
  });
  const [subscription, setSubscription] = useState<any>({
    plan: "FREE",
    status: "TRIALING",
    isDemoAccount: false,
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({ name: payload.name || "", email: payload.email });
        fetchSubscription();
      } catch (error) {
        console.error("Token parse error:", error);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const fetchSubscription = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/subscription", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setSubscription(data);
      }
    } catch (error) {
      console.error("Fetch subscription error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: user.name, email: user.email }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to save profile");
        return;
      }

      if (data.token) localStorage.setItem("token", data.token);
      setUser({ name: data.name || "", email: data.email || "" });
      alert("Profile saved successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Error saving profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Account Settings"
      description="Manage your personal information and account security"
    >
      <div className="space-y-4">
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Profile Information</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Update your personal information and account details
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={user.name}
                onChange={(e) => setUser({ ...user, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={user.email}
                onChange={(e) => setUser({ ...user, email: e.target.value })}
                disabled={!!subscription.isDemoAccount}
                className="disabled:opacity-70"
              />
              {subscription.isDemoAccount && (
                <p className="text-xs text-muted-foreground">
                  Demo email cannot be changed.
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving || !!subscription.isDemoAccount}
          >
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
          {subscription.isDemoAccount && (
            <p className="text-xs text-muted-foreground">
              Editing is disabled while signed in with a demo account.
            </p>
          )}
        </section>

        <section className="space-y-4 border-t border-gray-100 pt-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Lock className="h-5 w-5 text-brand-blue" />
              Change Password
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {subscription.isDemoAccount
                ? "Demo account passwords are fixed so visitors can always sign in."
                : "Update your password regularly to keep your account secure"}
            </p>
          </div>
          {subscription.isDemoAccount ? (
            <p className="text-sm text-muted-foreground">
              Password changes are disabled on demo accounts.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="current">Current Password</Label>
                <PasswordInput id="current" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new">New Password</Label>
                <PasswordInput id="new" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm New Password</Label>
                <PasswordInput id="confirm" />
              </div>
              <Button>
                <Lock className="mr-2 h-4 w-4" />
                Update Password
              </Button>
            </>
          )}
        </section>

        <section className="space-y-4 border-t border-red-200 pt-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-red-900">
              <Trash2 className="h-5 w-5" />
              Danger Zone
            </h2>
            <p className="mt-0.5 text-sm text-red-700">
              Permanent actions - please be careful
            </p>
          </div>
          <p className="text-sm text-red-800">
            Once you delete your account, there is no going back. All your data, chatbots, and conversations will be permanently deleted.
          </p>
          <Button variant="destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Account
          </Button>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default function AccountSettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <AccountSettingsContent />
    </Suspense>
  );
}

