"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, IndianRupee, LifeBuoy, Megaphone, MessagesSquare, Settings, UserPlus, Users } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  Avatar,
  EmptyState,
  LoadingRows,
  Panel,
  StatStrip,
  formatNumber,
  formatRelative,
  toTitle,
} from "@/components/console/page";

type Stats = {
  totalAccounts: number;
  totalAdmins: number;
  superAdmins: number;
  totalChatbots: number;
  totalConversations: number;
  totalMessages: number;
  activeSubscriptions: number;
  newCustomers30: number;
  revenue: number;
  revenueLast30Days: number;
  recentUsers: Array<{ id: string; email: string; name: string; plan: string; status: string | null; createdAt: string }>;
  recentTransactions: Array<{ id: string; userEmail: string; userName: string; plan: string; price: number; createdAt: string }>;
};

const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export default function SuperAdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/super-admin/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setStats(data))
      .catch((error) => console.error("Error fetching admin stats:", error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SuperAdminLayout
      title="Platform overview"
      description="Customers, revenue and usage across every workspace."
      actions={
        <Button asChild>
          <Link href="/super-admin/admins">View customers</Link>
        </Button>
      }
    >
      <StatStrip
        loading={loading}
        items={[
          {
            label: "Revenue, last 30 days",
            value: inr(stats?.revenueLast30Days ?? 0),
            hint: `${inr(stats?.revenue ?? 0)} all time`,
            icon: IndianRupee,
          },
          {
            label: "Paying customers",
            value: formatNumber(stats?.activeSubscriptions),
            hint: `of ${formatNumber(stats?.totalAdmins)} customer accounts`,
            href: "/super-admin/admins",
            icon: Users,
          },
          {
            label: "New customers",
            value: formatNumber(stats?.newCustomers30),
            hint: "Signed up in the last 30 days",
            icon: UserPlus,
          },
          {
            label: "Conversations",
            value: formatNumber(stats?.totalConversations),
            hint: `${formatNumber(stats?.totalChatbots)} chatbots · ${formatNumber(stats?.totalMessages)} messages`,
            icon: MessagesSquare,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Newest customers"
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/super-admin/admins">View all</Link>
            </Button>
          }
          flush
        >
          {loading ? (
            <LoadingRows rows={5} />
          ) : !stats?.recentUsers.length ? (
            <EmptyState title="No customers yet" description="New sign-ups will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {stats.recentUsers.map((user) => (
                <li key={user.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={user.name || user.email} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{toTitle(user.plan)}</span>
                    <p className="mt-1 text-xs text-muted-foreground">{formatRelative(user.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent payments" description="Captured through Razorpay" flush>
          {loading ? (
            <LoadingRows rows={5} />
          ) : !stats?.recentTransactions.length ? (
            <EmptyState title="No payments yet" description="Completed checkouts will be listed here." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Customer</TH>
                  <TH>Plan</TH>
                  <TH className="text-right">Amount</TH>
                  <TH className="text-right">When</TH>
                </tr>
              </THead>
              <TBody>
                {stats.recentTransactions.map((payment) => (
                  <TR key={payment.id}>
                    <TD>
                      <p className="truncate font-medium">{payment.userName}</p>
                      <p className="truncate text-xs text-muted-foreground">{payment.userEmail}</p>
                    </TD>
                    <TD>
                      <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{toTitle(payment.plan)}</span>
                    </TD>
                    <TD className="text-right font-medium tabular-nums">{inr(payment.price)}</TD>
                    <TD className="whitespace-nowrap text-right text-muted-foreground">{formatRelative(payment.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { href: "/super-admin/admins", icon: Building2, title: "Customers", body: "Plans, usage and account status" },
          { href: "/super-admin/tickets", icon: LifeBuoy, title: "Support desk", body: "Reply to customer tickets" },
          { href: "/super-admin/notifications", icon: Megaphone, title: "Announcements", body: "Message every workspace" },
          { href: "/super-admin/settings", icon: Settings, title: "Settings", body: "Your profile and password" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="console-panel group flex items-center gap-3 px-4 py-3.5 transition-colors hover:border-slate-300"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              <item.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{item.title}</span>
              <span className="block truncate text-xs text-muted-foreground">{item.body}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </SuperAdminLayout>
  );
}
