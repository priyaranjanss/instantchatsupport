"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Users,
  Search,
  Bot,
  MessageCircle,
  Eye,
  Ban,
  CheckCircle2,
  AlertOctagon,
  Calendar,
  Layers,
  ArrowUpDown,
  UserCheck,
  Activity,
} from "lucide-react";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isSuspended: boolean;
  createdAt: string;
  _count?: {
    chatbots: number;
    conversations: number;
  };
  subscription?: {
    plan: string;
    effectivePlan?: string;
    status: string;
  } | null;
}

export default function SuperAdminAdminsPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch("/api/super-admin/admins?limit=100", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Error fetching admins:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSuspend = async (user: AdminUser) => {
    const action = user.isSuspended ? "unsuspend" : "suspend";
    const confirmed = await confirmDialog({
      title: user.isSuspended ? "Unsuspend account?" : "Suspend account?",
      description: `Are you sure you want to ${action} the account for ${user.email}?`,
      confirmText: user.isSuspended ? "Unsuspend" : "Suspend",
      tone: user.isSuspended ? "default" : "destructive",
    });
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/super-admin/admins/${user.id}/suspend`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ suspend: !user.isSuspended }),
      });

      if (res.ok) {
        const data = await res.json();
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, isSuspended: data.user.isSuspended } : u))
        );
      } else {
        const data = await res.json();
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to update account status", tone: "error" });
      }
    } catch (error) {
      console.error("Error updating suspension:", error);
      void alertDialog({ title: "Something went wrong", description: "Error updating account status", tone: "error" });
    }
  };

  const handleViewDetails = async (userId: string) => {
    setLoadingDetails(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/super-admin/admins/${userId}/details`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedUser(data);
        setDetailsDialogOpen(true);
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.name && u.name.toLowerCase().includes(search.toLowerCase()));

    if (statusFilter === "ACTIVE") return matchesSearch && !u.isSuspended;
    if (statusFilter === "SUSPENDED") return matchesSearch && u.isSuspended;
    return matchesSearch;
  });

  const activeCount = users.filter((u) => !u.isSuspended).length;
  const suspendedCount = users.filter((u) => u.isSuspended).length;
  const totalChatbots = users.reduce((acc, u) => acc + (u._count?.chatbots || 0), 0);

  return (
    <SuperAdminLayout
      title="Customer Accounts"
      description="Manage SaaS customer accounts, review subscriptions, chatbot usage, and access statuses."
    >
      <SuperAdminPageBody>
        <div className="space-y-4">
          {/* KPI Stat Cards Ribbon */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Admins</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-blue-500/15 text-blue-600 border border-blue-500/25 shadow-2xs">
                  <Users className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{users.length}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Registered accounts</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active Accounts</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 shadow-2xs">
                  <Activity className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">{activeCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Fully operational</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Suspended Accounts</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-rose-500/15 text-rose-600 border border-rose-500/25 shadow-2xs">
                  <AlertOctagon className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-rose-600 dark:text-rose-400 relative z-10">{suspendedCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Access restricted</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Chatbots</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-amber-500/15 text-amber-600 border border-amber-500/25 shadow-2xs">
                  <Bot className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{totalChatbots}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Across all admins</p>
            </div>
          </div>

          {/* Table Container Card */}
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <CardTitle className="font-semibold text-foreground">Customer Accounts ({filteredUsers.length})</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">Search and inspect customer organization administrators</p>
              </div>

              {/* Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-muted/20"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-36 h-8 text-xs bg-muted/20">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL" className="text-xs">All Accounts</SelectItem>
                    <SelectItem value="ACTIVE" className="text-xs">Active Only</SelectItem>
                    <SelectItem value="SUSPENDED" className="text-xs">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">Loading customer accounts...</div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">No customer admins found matching filters.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                      <tr>
                        <th className="p-3">Customer Admin</th>
                        <th className="p-3">Plan</th>
                        <th className="p-3">Chatbots</th>
                        <th className="p-3">Conversations</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-muted/40 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted font-bold text-foreground border border-border">
                                {u.email?.[0]?.toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">{u.name || u.email.split("@")[0]}</p>
                                <p className="text-[11px] text-muted-foreground font-mono">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[10px] font-bold uppercase">
                               {u.subscription?.effectivePlan || u.subscription?.plan || "FREE"}
                            </Badge>
                          </td>
                          <td className="p-3 font-semibold text-foreground">{u._count?.chatbots || 0}</td>
                          <td className="p-3 font-semibold text-foreground">{u._count?.conversations || 0}</td>
                          <td className="p-3">
                            {u.isSuspended ? (
                              <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[10px] font-bold">
                                Suspended
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px] font-bold">
                                Active
                              </Badge>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => handleViewDetails(u.id)}
                            >
                              <Eye className="mr-1 h-3 w-3" /> Details
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-7 px-2 text-xs ${
                                u.isSuspended ? "text-emerald-600 hover:text-emerald-700" : "text-rose-600 hover:text-rose-700"
                              }`}
                              onClick={() => handleToggleSuspend(u)}
                            >
                              <Ban className="mr-1 h-3 w-3" /> {u.isSuspended ? "Unsuspend" : "Suspend"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* User Details Modal */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="sm:max-w-lg rounded-sm border border-border bg-card p-6 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground">Admin Account Inspector</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Detailed metrics for customer admin account
              </DialogDescription>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4 text-xs py-2">
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold border border-primary/20">
                    {selectedUser.email?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-foreground">{selectedUser.name || "No name"}</p>
                    <p className="text-muted-foreground font-mono">{selectedUser.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Plan</p>
                     <p className="font-bold text-foreground">{selectedUser.subscription?.effectivePlan || selectedUser.subscription?.plan || "FREE"}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Status</p>
                    <p className="font-bold text-foreground">{selectedUser.isSuspended ? "Suspended" : "Active"}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Total Chatbots</p>
                    <p className="font-bold text-foreground">{selectedUser._count?.chatbots || 0}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-card space-y-1">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Conversations</p>
                    <p className="font-bold text-foreground">{selectedUser._count?.conversations || 0}</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
