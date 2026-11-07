"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, CreditCard, MessagesSquare, Users } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  Avatar,
  DetailList,
  EmptyState,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  StatStrip,
  StatusBadge,
  Toolbar,
  formatDate,
  formatNumber,
  toTitle,
} from "@/components/console/page";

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
      const res = await fetch("/api/super-admin/admins?limit=100");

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
      const res = await fetch(`/api/super-admin/admins/${user.id}/suspend`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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
      const res = await fetch(`/api/super-admin/admins/${userId}/details`);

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

  const planOf = (user: AdminUser) => toTitle(user.subscription?.effectivePlan || user.subscription?.plan || "FREE");

  return (
    <SuperAdminLayout
      title="Customers"
      description="Every workspace on the platform, with its plan, usage and access."
      actions={
        <Button variant="outline" onClick={fetchUsers} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <StatStrip
        loading={loading}
        items={[
          { label: "Customers", value: formatNumber(users.length), hint: `${formatNumber(suspendedCount)} suspended`, icon: Users },
          {
            label: "On a paid plan",
            value: formatNumber(users.filter((u) => (u.subscription?.effectivePlan || u.subscription?.plan || "FREE") !== "FREE").length),
            icon: CreditCard,
          },
          { label: "Chatbots", value: formatNumber(totalChatbots), hint: "Across all workspaces", icon: Bot },
          {
            label: "Conversations",
            value: formatNumber(users.reduce((acc, u) => acc + (u._count?.conversations || 0), 0)),
            icon: MessagesSquare,
          },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Search name or email" className="sm:w-72" />
        <Segmented
          label="Account status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "ALL", label: "All", count: users.length },
            { value: "ACTIVE", label: "Active", count: activeCount },
            { value: "SUSPENDED", label: "Suspended", count: suspendedCount },
          ]}
        />
      </Toolbar>

      <Panel flush>
        {loading ? (
          <LoadingRows rows={6} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState title={users.length === 0 ? "No customers yet" : "No customers match"} description="Try a different search or filter." />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Customer</TH>
                <TH>Plan</TH>
                <TH className="text-right">Chatbots</TH>
                <TH className="text-right">Conversations</TH>
                <TH>Status</TH>
                <TH>Joined</TH>
                <TH className="text-right">
                  <span className="sr-only">Actions</span>
                </TH>
              </tr>
            </THead>
            <TBody>
              {filteredUsers.map((user) => (
                <TR key={user.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar name={user.name || user.email} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{user.name || user.email.split("@")[0]}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{planOf(user)}</span>
                  </TD>
                  <TD className="text-right tabular-nums">{formatNumber(user._count?.chatbots)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(user._count?.conversations)}</TD>
                  <TD>
                    <StatusBadge status={user.isSuspended ? "SUSPENDED" : "ACTIVE"} />
                  </TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatDate(user.createdAt)}</TD>
                  <TD>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleViewDetails(user.id)} disabled={loadingDetails}>
                        Details
                      </Button>
                      <Button
                        variant={user.isSuspended ? "outline" : "destructive-outline"}
                        size="sm"
                        onClick={() => handleToggleSuspend(user)}
                      >
                        {user.isSuspended ? "Unsuspend" : "Suspend"}
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-md">
          {selectedUser ? (
            <>
              <DialogHeader>
                <DialogTitle>{selectedUser.name || selectedUser.email}</DialogTitle>
                <DialogDescription>{selectedUser.email}</DialogDescription>
              </DialogHeader>
              <DetailList
                items={[
                  { label: "Plan", value: toTitle(selectedUser.subscription?.effectivePlan || selectedUser.subscription?.plan || "FREE") },
                  { label: "Subscription", value: selectedUser.subscription?.status ? toTitle(selectedUser.subscription.status) : "None" },
                  { label: "Account", value: <StatusBadge status={selectedUser.isSuspended ? "SUSPENDED" : "ACTIVE"} /> },
                  { label: "Chatbots", value: formatNumber(selectedUser._count?.chatbots) },
                  { label: "Conversations", value: formatNumber(selectedUser._count?.conversations) },
                  { label: "Joined", value: formatDate(selectedUser.createdAt) },
                ]}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
