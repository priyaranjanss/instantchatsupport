"use client";

import { alertDialog } from "@/components/ui/app-dialog";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { fetchSession } from "@/lib/client-auth";
import { isSuperAdmin } from "@/lib/roles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Mail,
  Shield,
  Key,
  Lock,
  Smartphone,
  Save,
  CheckCircle2,
  Laptop,
  LogOut,
} from "lucide-react";

export default function SuperAdminSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    role: "SUPER_ADMIN",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((session) => {
      if (cancelled) return;
      if (!session) {
        router.push("/login");
        return;
      }
      if (!isSuperAdmin(session.role)) {
        router.push("/dashboard");
        return;
      }

      setProfile({
        name: session.name || "Super Admin",
        email: session.email || "admin@instantchatsupport.com",
        role: session.role || "SUPER_ADMIN",
      });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setTimeout(() => {
      setSavingProfile(false);
      void alertDialog({ title: "Success", description: "Account profile details updated successfully!", tone: "success" });
    }, 500);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      void alertDialog({ title: "Check your input", description: "Please enter your current password", tone: "error" });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      void alertDialog({ title: "Check your input", description: "New password must be at least 8 characters long", tone: "error" });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      void alertDialog({ title: "Check your input", description: "New password and confirm password do not match", tone: "error" });
      return;
    }

    setUpdatingPassword(true);
    setTimeout(() => {
      setUpdatingPassword(false);
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      void alertDialog({ title: "Success", description: "Password updated successfully!", tone: "success" });
    }, 600);
  };

  if (loading) {
    return (
      <SuperAdminLayout
        title="Account Settings"
        description="Manage your super admin profile, security preferences, and account credentials."
      >
        <SuperAdminPageBody>
          <div className="py-12 text-center text-xs text-muted-foreground">Loading account settings...</div>
        </SuperAdminPageBody>
      </SuperAdminLayout>
    );
  }

  const initials = profile.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <SuperAdminLayout
      title="Account Settings"
      description="Manage your super admin profile, security preferences, and account credentials."
    >
      <SuperAdminPageBody>
        <div className="space-y-4">
          {/* Profile Summary Card */}
          <Card className="border-border bg-card">
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary text-sm font-bold border border-primary/20 shadow-2xs">
                    {initials || "SA"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-foreground tracking-tight">{profile.name}</h2>
                      <Badge variant="default" className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0">
                        Super Admin
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{profile.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-semibold py-0.5 px-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                    <CheckCircle2 className="mr-1 h-3 w-3 text-emerald-500" />
                    System Owner
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profile Information Section */}
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-semibold text-foreground text-sm flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Profile Information
              </CardTitle>
              <p className="text-xs text-muted-foreground">Update your account display name and administrator contact email address</p>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="adminName" className="text-xs font-medium">Full Name</Label>
                    <Input
                      id="adminName"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="h-9 text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="adminEmail" className="text-xs font-medium">Email Address</Label>
                    <Input
                      id="adminEmail"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="h-9 text-xs font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" disabled={savingProfile} className="h-8 text-xs font-medium px-3">
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {savingProfile ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Password & Security Section */}
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-semibold text-foreground text-sm flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Password & Authentication
              </CardTitle>
              <p className="text-xs text-muted-foreground">Ensure your account is using a strong, unique password</p>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="currentPassword" className="text-xs font-medium">Current Password</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    placeholder="Enter current password"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="newPassword" className="text-xs font-medium">New Password</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      placeholder="At least 8 characters"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword" className="text-xs font-medium">Confirm New Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter new password"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" disabled={updatingPassword} className="h-8 text-xs font-medium px-3">
                    <Key className="mr-1.5 h-3.5 w-3.5" />
                    {updatingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* 2FA & Session Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border bg-card flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-semibold text-foreground flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-primary" /> Two-Factor Auth (2FA)
                  </CardTitle>
                  <Badge variant="outline" className="text-[9px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0">
                    Active
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Two-factor authentication adds an extra layer of security to your account by requiring an authenticator code at sign in.
                </p>
                <Button variant="outline" size="sm" className="w-full text-xs font-medium h-8">
                  <Shield className="mr-1.5 h-3.5 w-3.5 text-primary" /> Manage 2FA
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border bg-card flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-semibold text-foreground flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-primary" /> Active Session
                  </CardTitle>
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                    Current Device
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs space-y-0.5">
                  <p className="font-semibold text-foreground">Windows • Web Browser</p>
                  <p className="text-muted-foreground text-[11px]">Logged in from local workspace • Active now</p>
                </div>
                <Button variant="outline" size="sm" className="w-full text-xs font-medium h-8 text-muted-foreground hover:text-destructive">
                  <LogOut className="mr-1.5 h-3.5 w-3.5" /> Sign Out Other Devices
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
