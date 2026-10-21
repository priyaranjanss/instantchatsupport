"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, ShieldAlert, Users, UserCheck, Calendar, Crown, Trash2 } from "lucide-react";

interface SuperAdminUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
}

export default function SuperAdminOwnersPage() {
  const router = useRouter();
  const [owners, setOwners] = useState<SuperAdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOwners();
  }, []);

  const fetchOwners = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const payload = JSON.parse(atob(token.split(".")[1]));
      setCurrentUserId(payload.userId || payload.id || null);

      const res = await fetch("/api/super-admin/owners", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setOwners(data);
      }
    } catch (error) {
      console.error("Error fetching owners:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (user: SuperAdminUser) => {
    const confirmed = await confirmDialog({
      title: "Revoke Super Admin access?",
      description: `${user.email} will become a standard customer Admin.`,
      confirmText: "Revoke access",
      tone: "destructive",
    });
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/super-admin/owners/${user.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setOwners((prev) => prev.filter((o) => o.id !== user.id));
      } else {
        const data = await res.json();
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to revoke access", tone: "error" });
      }
    } catch (error) {
      console.error("Error revoking super admin:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to revoke access", tone: "error" });
    }
  };

  return (
    <SuperAdminLayout
      title="Super Admin Team"
      description="Manage system operators and platform managers with full administrative control."
    >
      <SuperAdminPageBody>
        <div className="space-y-4">
          {/* KPI Ribbon */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Platform Operators</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-rose-500/15 text-rose-600 border border-rose-500/25 shadow-2xs">
                  <Shield className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{owners.length}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Super Admin accounts</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Access Privilege</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 shadow-2xs">
                  <Crown className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">FULL</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">System & tenant access</p>
            </div>
          </div>

          {/* Table Container Card */}
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-semibold text-foreground">Super Admin Members ({owners.length})</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">Authorized platform managers with root access privileges</p>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">Loading team members...</div>
              ) : owners.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">No Super Admins registered.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                      <tr>
                        <th className="p-3">Operator Name & Email</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Member Since</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {owners.map((o) => {
                        const isSelf = o.id === currentUserId;
                        return (
                          <tr key={o.id} className="hover:bg-muted/40 transition-colors">
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 font-bold border border-rose-500/20">
                                  {o.email?.[0]?.toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <p className="font-semibold text-foreground">{o.name || o.email.split("@")[0]}</p>
                                    {isSelf && (
                                      <Badge variant="secondary" className="text-[9px] px-1 py-0 font-bold">
                                        YOU
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground font-mono">{o.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[10px] font-bold">
                                SUPER ADMIN
                              </Badge>
                            </td>
                            <td className="p-3 text-muted-foreground">
                              {new Date(o.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-3 text-right">
                              {!isSelf && owners.length > 1 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
                                  onClick={() => handleRevoke(o)}
                                >
                                  <Trash2 className="mr-1 h-3 w-3" /> Revoke
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
