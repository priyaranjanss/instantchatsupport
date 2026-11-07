"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Check, Circle, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { alertDialog } from "@/components/ui/app-dialog";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Avatar, Field } from "@/components/console/page";
import { fetchSession, clearSessionCache } from "@/lib/client-auth";
import { cn } from "@/lib/utils";

/** Settings section: title and explanation on the left, the form card on the right. */
function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof UserRound;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-border pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10">
      <div>
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600">
            <Icon className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="console-panel max-w-2xl overflow-hidden">{children}</div>
    </section>
  );
}

function Requirement({ met, children }: { met: boolean; children: ReactNode }) {
  return (
    <li className={cn("flex items-center gap-2 text-xs", met ? "text-emerald-700" : "text-muted-foreground")}>
      {met ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
      {children}
    </li>
  );
}

export default function SuperAdminSettingsPage() {
  const [saved, setSaved] = useState({ name: "", email: "" });
  const [profile, setProfile] = useState({ name: "", email: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    fetchSession().then((session) => {
      if (!session) return;
      const next = { name: session.name || "", email: session.email || "" };
      setSaved(next);
      setProfile(next);
    });
  }, []);

  const profileChanged = profile.name !== saved.name || profile.email !== saved.email;
  const longEnough = passwords.newPassword.length >= 8;
  const matches = Boolean(passwords.newPassword) && passwords.newPassword === passwords.confirmPassword;
  const differs = Boolean(passwords.newPassword) && passwords.newPassword !== passwords.currentPassword;
  const passwordReady = Boolean(passwords.currentPassword) && longEnough && matches && differs;

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profile.name, email: profile.email }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to update profile");
      clearSessionCache();
      setSaved(profile);
      void alertDialog({ title: "Saved", description: "Your profile was updated.", tone: "success" });
    } catch (error: any) {
      void alertDialog({ title: "Could not save", description: error.message, tone: "error" });
    } finally {
      setSavingProfile(false);
    }
  };

  const updatePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!passwordReady) return;
    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to update password");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      void alertDialog({ title: "Password updated", description: "Use your new password next time you sign in.", tone: "success" });
    } catch (error: any) {
      void alertDialog({ title: "Could not update password", description: error.message, tone: "error" });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const displayName = saved.name || saved.email.split("@")[0] || "Administrator";

  return (
    <SuperAdminLayout title="Settings" description="Your administrator account.">
      {/* Account summary */}
      <div className="console-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar name={saved.name || saved.email} className="h-14 w-14 text-base" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate text-lg font-semibold tracking-tight">{displayName}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[11px] font-semibold text-white">
              <ShieldCheck className="h-3 w-3 text-primary-yellow" />
              Super admin
            </span>
          </p>
          <p className="truncate text-sm text-muted-foreground">{saved.email || "—"}</p>
        </div>
        <p className="text-xs text-muted-foreground sm:max-w-[16rem] sm:text-right">
          Full access to every customer workspace, support ticket and platform setting.
        </p>
      </div>

      <div className="space-y-6 pt-2">
        <SettingsSection
          icon={UserRound}
          title="Profile"
          description="How you appear in this console. Your email is also the address you sign in with."
        >
          <form onSubmit={saveProfile}>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="adminName">
                <Input
                  id="adminName"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  autoComplete="name"
                />
              </Field>
              <Field label="Email" htmlFor="adminEmail">
                <Input
                  id="adminEmail"
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  autoComplete="email"
                  required
                />
              </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-canvas/60 px-5 py-3">
              {profileChanged ? (
                <Button type="button" variant="ghost" onClick={() => setProfile(saved)}>
                  Cancel
                </Button>
              ) : null}
              <Button type="submit" disabled={savingProfile || !profileChanged}>
                {savingProfile ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </form>
        </SettingsSection>

        <SettingsSection
          icon={KeyRound}
          title="Password"
          description="Use a long password you don't use anywhere else. Changing it keeps you signed in here and signs out every other device."
        >
          <form onSubmit={updatePassword}>
            <div className="space-y-4 p-5">
              <Field label="Current password" htmlFor="currentPassword">
                <PasswordInput
                  id="currentPassword"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  required
                  autoComplete="current-password"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="New password" htmlFor="newPassword">
                  <PasswordInput
                    id="newPassword"
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    required
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm new password" htmlFor="confirmPassword">
                  <PasswordInput
                    id="confirmPassword"
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    required
                    autoComplete="new-password"
                  />
                </Field>
              </div>
              <ul className="grid gap-1.5 rounded-lg bg-slate-50 px-3 py-2.5 sm:grid-cols-3" aria-live="polite">
                <Requirement met={longEnough}>At least 8 characters</Requirement>
                <Requirement met={matches}>Passwords match</Requirement>
                <Requirement met={differs}>Different from current</Requirement>
              </ul>
            </div>
            <div className="flex items-center justify-end border-t border-border bg-canvas/60 px-5 py-3">
              <Button type="submit" disabled={updatingPassword || !passwordReady}>
                {updatingPassword ? "Updating…" : "Update password"}
              </Button>
            </div>
          </form>
        </SettingsSection>
      </div>
    </SuperAdminLayout>
  );
}
