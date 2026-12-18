"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, CreditCard, FlaskConical, MessagesSquare, Users } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  Avatar,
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
  formatRelative,
  toTitle,
} from "@/components/console/page";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isSuspended: boolean;
  emailVerified?: boolean;
  createdAt: string;
  countsAsReal: boolean;
  canChangeCounting: boolean;
  isPaying?: boolean;
  lastLoginAt?: string | null;
  lastChatAt?: string | null;
  _count?: {
    chatbots: number;
    conversations: number;
    leads?: number;
  };
  subscription?: {
    plan: string;
    effectivePlan?: string;
    status: string;
    isTrial?: boolean;
  } | null;
}

type CountingFilter = "ALL" | "REAL" | "TESTING";
type StatusFilter = "ALL" | "ACTIVE" | "SUSPENDED";

function latest(...dates: Array<string | null | undefined>) {
  const times = dates.filter(Boolean).map((date) => new Date(date as string).getTime());
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

export default function SuperAdminAdminsPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [countingFilter, setCountingFilter] = useState<CountingFilter>("ALL");
  const [savingCounting, setSavingCounting] = useState<string | null>(null);

  useEffect(() => {
    // The overview links here with ?counting=REAL or ?counting=TESTING.
    const fromUrl = new URLSearchParams(window.location.search).get("counting")?.toUpperCase();
    if (fromUrl === "REAL" || fromUrl === "TESTING") setCountingFilter(fromUrl);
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
      const res = await fetch(`/api/super-admin/admins/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSuspended: !user.isSuspended }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isSuspended: data.user.isSuspended } : u)));
      } else {
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to update account status", tone: "error" });
      }
    } catch (error) {
      console.error("Error updating suspension:", error);
      void alertDialog({ title: "Something went wrong", description: "Error updating account status", tone: "error" });
    }
  };

  const handleCounting = async (user: AdminUser, countAsReal: boolean) => {
    setSavingCounting(user.id);
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, countsAsReal: countAsReal } : u)));
    try {
      const res = await fetch(`/api/super-admin/admins/${user.id}/counting`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countAsReal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not change how this workspace is counted");
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, countsAsReal: data.user.countsAsReal } : u)));
    } catch (error) {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, countsAsReal: user.countsAsReal } : u)));
      void alertDialog({
        title: "Something went wrong",
        description: error instanceof Error ? error.message : "Could not change how this workspace is counted",
        tone: "error",
      });
    } finally {
      setSavingCounting(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const term = search.toLowerCase();
    const matchesSearch = u.email.toLowerCase().includes(term) || (u.name && u.name.toLowerCase().includes(term));
    if (!matchesSearch) return false;
    if (countingFilter === "REAL" && !u.countsAsReal) return false;
    if (countingFilter === "TESTING" && u.countsAsReal) return false;
    if (statusFilter === "ACTIVE") return !u.isSuspended;
    if (statusFilter === "SUSPENDED") return u.isSuspended;
    return true;
  });

  const realUsers = users.filter((u) => u.countsAsReal);
  const testingCount = users.length - realUsers.length;
  const activeCount = users.filter((u) => !u.isSuspended).length;
  const suspendedCount = users.length - activeCount;

  const planOf = (user: AdminUser) => toTitle(user.subscription?.effectivePlan || user.subscription?.plan || "FREE");

  return (
    <SuperAdminLayout
      title="Customers"
      description="Every workspace with its plan, usage and access. Switch a workspace to Testing to leave it out of every count."
      actions={
        <Button variant="outline" onClick={fetchUsers} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <StatStrip
        loading={loading}
        items={[
          {
            label: "Real customers",
            value: formatNumber(realUsers.length),
            hint: `${formatNumber(realUsers.filter((u) => u.isSuspended).length)} suspended`,
            icon: Users,
          },
          {
            label: "Paying",
            value: formatNumber(realUsers.filter((u) => u.isPaying).length),
            hint: `${formatNumber(realUsers.filter((u) => u.subscription?.isTrial).length)} on a trial`,
            icon: CreditCard,
          },
          {
            label: "Chatbots",
            value: formatNumber(realUsers.reduce((acc, u) => acc + (u._count?.chatbots || 0), 0)),
            hint: "Across real workspaces",
            icon: Bot,
          },
          {
            label: "Conversations",
            value: formatNumber(realUsers.reduce((acc, u) => acc + (u._count?.conversations || 0), 0)),
            hint: "Across real workspaces",
            icon: MessagesSquare,
          },
          {
            label: "Testing",
            value: formatNumber(testingCount),
            hint: "Not counted anywhere",
            icon: FlaskConical,
          },
        ]}
      />

      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Search name or email" className="sm:w-72" />
        <Segmented
          label="Counted as"
          value={countingFilter}
          onChange={setCountingFilter}
          options={[
            { value: "ALL", label: "All", count: users.length },
            { value: "REAL", label: "Real", count: realUsers.length },
            { value: "TESTING", label: "Testing", count: testingCount },
          ]}
        />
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
                <TH>Last active</TH>
                <TH>Status</TH>
                <TH>Counted as</TH>
                <TH>Joined</TH>
                <TH className="text-right">
                  <span className="sr-only">Actions</span>
                </TH>
              </tr>
            </THead>
            <TBody>
              {filteredUsers.map((user) => (
                <TR key={user.id} className={user.countsAsReal ? undefined : "bg-amber-50/40"}>
                  <TD>
                    <Link href={`/super-admin/admins/${user.id}`} className="group flex items-center gap-3">
                      <Avatar name={user.name || user.email} />
                      <div className="min-w-0">
                        <p className="truncate font-medium group-hover:underline">{user.name || user.email.split("@")[0]}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </Link>
                  </TD>
                  <TD>
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{planOf(user)}</span>
                    {user.isPaying ? <p className="mt-1 text-xs text-emerald-700">Paying</p> : null}
                    {user.subscription?.isTrial ? <p className="mt-1 text-xs text-muted-foreground">Trial</p> : null}
                  </TD>
                  <TD className="text-right tabular-nums">{formatNumber(user._count?.chatbots)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(user._count?.conversations)}</TD>
                  <TD className="whitespace-nowrap text-muted-foreground">
                    {formatRelative(latest(user.lastLoginAt, user.lastChatAt))}
                  </TD>
                  <TD>
                    <StatusBadge status={user.isSuspended ? "SUSPENDED" : "ACTIVE"} />
                  </TD>
                  <TD>
                    <label className="inline-flex items-center gap-2 text-xs font-medium">
                      <Switch
                        checked={user.countsAsReal}
                        disabled={!user.canChangeCounting || savingCounting === user.id}
                        onCheckedChange={(checked) => handleCounting(user, checked)}
                        aria-label={`Count ${user.email} as a real customer`}
                      />
                      <span className={user.countsAsReal ? "text-foreground" : "text-amber-700"}>
                        {user.countsAsReal ? "Real" : "Testing"}
                      </span>
                    </label>
                  </TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatDate(user.createdAt)}</TD>
                  <TD>
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/super-admin/admins/${user.id}`}>Details</Link>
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
    </SuperAdminLayout>
  );
}
