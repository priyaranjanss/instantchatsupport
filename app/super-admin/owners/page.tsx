"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, ShieldCheck, UserCheck } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/console/page";
import { fetchSession } from "@/lib/client-auth";

interface SuperAdminUser {
  id: string;
  email: string;
  name: string | null;
  isSuspended?: boolean;
  createdAt: string;
}

const DAY = 24 * 60 * 60 * 1000;

export default function SuperAdminOwnersPage() {
  const [owners, setOwners] = useState<SuperAdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED">("ALL");

  useEffect(() => {
    (async () => {
      try {
        const session = await fetchSession();
        setCurrentUserId(session?.userId ?? null);
        const res = await fetch("/api/super-admin/admins?role=SUPER_ADMIN&limit=100");
        if (res.ok) {
          const data = await res.json();
          setOwners(data.users || []);
        }
      } catch (error) {
        console.error("Error fetching administrators:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const activeCount = owners.filter((owner) => !owner.isSuspended).length;
  const suspendedCount = owners.length - activeCount;
  const recentCount = owners.filter((owner) => Date.now() - +new Date(owner.createdAt) < 30 * DAY).length;
  const latest = owners.reduce<SuperAdminUser | null>(
    (acc, owner) => (!acc || new Date(owner.createdAt) > new Date(acc.createdAt) ? owner : acc),
    null
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return owners.filter((owner) => {
      const matchesStatus =
        statusFilter === "ALL" || (statusFilter === "SUSPENDED" ? owner.isSuspended : !owner.isSuspended);
      const matchesSearch =
        !query || owner.email.toLowerCase().includes(query) || (owner.name || "").toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [owners, search, statusFilter]);

  return (
    <SuperAdminLayout
      title="Administrators"
      description="People with full access to this console. Their accounts are always left out of platform counts."
    >
      <StatStrip
        loading={loading}
        items={[
          {
            label: "Administrators",
            value: formatNumber(owners.length),
            hint: suspendedCount ? `${formatNumber(suspendedCount)} suspended` : "All active",
            icon: ShieldCheck,
          },
          { label: "Active", value: formatNumber(activeCount), hint: "Can sign in to this console", icon: UserCheck },
          {
            label: "Added in 30 days",
            value: formatNumber(recentCount),
            hint: latest ? `Latest on ${formatDate(latest.createdAt)}` : undefined,
            icon: CalendarPlus,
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
            { value: "ALL", label: "All", count: owners.length },
            { value: "ACTIVE", label: "Active", count: activeCount },
            { value: "SUSPENDED", label: "Suspended", count: suspendedCount },
          ]}
        />
      </Toolbar>

      <Panel
        flush
        footer={
          <p className="text-xs text-muted-foreground">
            Add administrators from the server with{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono">npm run seed:super-admin</code>.
          </p>
        }
      >
        {loading ? (
          <LoadingRows rows={4} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={owners.length === 0 ? "No administrators found" : "No administrators match"}
            description={owners.length === 0 ? undefined : "Try a different search or filter."}
          />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Administrator</TH>
                <TH>Role</TH>
                <TH>Status</TH>
                <TH>Counted as</TH>
                <TH>Added</TH>
              </tr>
            </THead>
            <TBody>
              {visible.map((owner) => (
                <TR key={owner.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar name={owner.name || owner.email} />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2">
                          <span className="truncate font-medium">{owner.name || owner.email.split("@")[0]}</span>
                          {owner.id === currentUserId ? <Badge variant="primary">You</Badge> : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{owner.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">Super admin</span>
                  </TD>
                  <TD>
                    <StatusBadge status={owner.isSuspended ? "SUSPENDED" : "ACTIVE"} />
                  </TD>
                  <TD>
                    <span
                      className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
                      title="Super admin accounts are always testing and never counted"
                    >
                      Testing, always
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatDate(owner.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </SuperAdminLayout>
  );
}
