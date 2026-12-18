"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bot, IndianRupee, MessagesSquare, Target, Users } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  DetailList,
  DistributionBar,
  EmptyState,
  LoadingRows,
  Panel,
  StatStrip,
  StatusBadge,
  formatDate,
  formatNumber,
  formatRelative,
  toTitle,
} from "@/components/console/page";
import { formatInr } from "@/lib/money";

type Details = {
  account: {
    id: string;
    email: string;
    name: string | null;
    role: string;
    emailVerified: boolean;
    pendingEmail: string | null;
    createdAt: string;
    updatedAt: string;
    isSuspended: boolean;
    suspendedAt: string | null;
    suspensionReason: string | null;
    lockedUntil: string | null;
    lockedNow: boolean;
    deletionScheduledAt: string | null;
    trialUsedAt: string | null;
    excludedFromCountsAt: string | null;
    organizationName: string | null;
    countsAsReal: boolean;
    canChangeCounting: boolean;
  };
  subscription: {
    plan: string;
    billingPlan: string;
    effectivePlan: string;
    status: string | null;
    hasAccess: boolean;
    isExpired: boolean;
    isTrial: boolean;
    isPaying: boolean;
    hasRealPayment: boolean;
    currentPeriodStart?: string | null;
    currentPeriodEnd: string | null;
    billingCountry?: string | null;
    billingState?: string | null;
    gstin?: string | null;
    tradeName?: string | null;
    createdAt?: string;
  };
  billing: {
    totalPaid: number;
    totalRefunded: number;
    invoices: number;
    payments: Array<{ id: string; plan: string; amount: number; razorpayPaymentId: string; periodStart: string; periodEnd: string; createdAt: string }>;
    refunds: Array<{ id: string; amount: number; status: string; creditNoteNumber: string | null; createdAt: string }>;
  };
  usage: {
    chatbots: number;
    activeChatbots: number;
    conversations: number;
    conversations30: number;
    conversationsByStatus: Array<{ status: string; count: number }>;
    messages: number;
    messages30: number;
    messagesBySender: Array<{ sender: string; count: number }>;
    averageRating: number | null;
    ratedConversations: number;
    knowledgeSources: number;
    unansweredQuestions: number;
    leads: number;
    leadsByStatus: Array<{ status: string; count: number }>;
    workflows: number;
    supportTickets: number;
    lastChatAt: string | null;
  };
  activity: {
    lastLoginAt: string | null;
    logins30: number;
    failedLogins30: number;
    usageAlerts: Array<{ meter: string; threshold: number; period: string; createdAt: string }>;
  };
  chatbots: Array<{
    id: string;
    name: string;
    websiteUrl: string | null;
    domains: string[];
    isActive: boolean;
    aiEnabled: boolean;
    aiModel: string;
    mode: string;
    responseStyle: string;
    woocommerceEnabled: boolean;
    syncNewPages: boolean;
    actionsPilot: boolean;
    createdAt: string;
    lastChatAt: string | null;
    _count: { conversations: number; knowledgeBase: number; leads: number; workflows: number };
  }>;
  recentConversations: Array<{
    id: string;
    chatbotName: string;
    status: string;
    rating: number | null;
    handedOff: boolean;
    messages: number;
    createdAt: string;
    updatedAt: string;
  }>;
  recentLeads: Array<{ id: string; status: string; source: string; chatbotName: string; createdAt: string }>;
  tickets: Array<{ id: string; title: string; status: string; priority: string; category: string; createdAt: string; lastMessageAt: string | null }>;
};

const SENDER_LABELS: Record<string, string> = { USER: "Visitors", BOT: "AI replies", AGENT: "Team replies", ADMIN: "Owner replies" };

function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "amber" | "emerald" }) {
  const toneClass =
    tone === "amber"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : tone === "emerald"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-border text-foreground";
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${toneClass}`}>{children}</span>;
}

export default function SuperAdminWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [details, setDetails] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [savingCounting, setSavingCounting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/super-admin/admins/${id}/details`);
      if (res.status === 404) setNotFound(true);
      else if (res.ok) setDetails(await res.json());
    } catch (error) {
      console.error("Error fetching workspace details:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCounting = async (countAsReal: boolean) => {
    if (!details) return;
    setSavingCounting(true);
    try {
      const res = await fetch(`/api/super-admin/admins/${details.account.id}/counting`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countAsReal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not change how this workspace is counted");
      setDetails((prev) =>
        prev
          ? {
              ...prev,
              account: { ...prev.account, countsAsReal: data.user.countsAsReal, excludedFromCountsAt: data.user.excludedFromCountsAt },
            }
          : prev
      );
    } catch (error) {
      void alertDialog({
        title: "Something went wrong",
        description: error instanceof Error ? error.message : "Could not change how this workspace is counted",
        tone: "error",
      });
    } finally {
      setSavingCounting(false);
    }
  };

  const handleToggleSuspend = async () => {
    if (!details) return;
    const { account } = details;
    const confirmed = await confirmDialog({
      title: account.isSuspended ? "Unsuspend account?" : "Suspend account?",
      description: `Are you sure you want to ${account.isSuspended ? "unsuspend" : "suspend"} the account for ${account.email}?`,
      confirmText: account.isSuspended ? "Unsuspend" : "Suspend",
      tone: account.isSuspended ? "default" : "destructive",
    });
    if (!confirmed) return;
    const res = await fetch(`/api/super-admin/admins/${account.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSuspended: !account.isSuspended }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      void alertDialog({ title: "Something went wrong", description: data.error || "Failed to update account status", tone: "error" });
      return;
    }
    void load();
  };

  const backLink = (
    <Button asChild variant="outline">
      <Link href="/super-admin/admins">
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        All customers
      </Link>
    </Button>
  );

  if (loading && !details) {
    return (
      <SuperAdminLayout title="Workspace" actions={backLink}>
        <Panel flush>
          <LoadingRows rows={8} />
        </Panel>
      </SuperAdminLayout>
    );
  }

  if (notFound || !details) {
    return (
      <SuperAdminLayout title="Workspace" actions={backLink}>
        <Panel>
          <EmptyState
            title={notFound ? "Workspace not found" : "Could not load this workspace"}
            description={notFound ? "It may have been deleted." : "Try again in a moment."}
          />
        </Panel>
      </SuperAdminLayout>
    );
  }

  const { account, subscription, billing, usage, activity, chatbots, recentConversations, recentLeads, tickets } = details;
  const isSuper = account.role === "SUPER_ADMIN";

  return (
    <SuperAdminLayout
      title={account.name || account.email}
      description={account.email}
      actions={
        <>
          {backLink}
          {!isSuper ? (
            <Button variant={account.isSuspended ? "outline" : "destructive-outline"} onClick={handleToggleSuspend}>
              {account.isSuspended ? "Unsuspend" : "Suspend"}
            </Button>
          ) : null}
        </>
      }
    >
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Pill>{toTitle(subscription.effectivePlan || "FREE")}</Pill>
            {subscription.isPaying ? <Pill tone="emerald">Paying</Pill> : null}
            {subscription.isTrial ? <Pill>On trial</Pill> : null}
            <StatusBadge status={account.isSuspended ? "SUSPENDED" : "ACTIVE"} />
            {account.emailVerified ? <Pill>Email verified</Pill> : <Pill tone="amber">Email not verified</Pill>}
            {isSuper ? <Pill>Super admin</Pill> : null}
            {account.deletionScheduledAt ? <Pill tone="amber">Deletion on {formatDate(account.deletionScheduledAt)}</Pill> : null}
          </div>
          <label className="flex items-center gap-3 rounded-lg border border-border px-3 py-2">
            <Switch
              checked={account.countsAsReal}
              disabled={!account.canChangeCounting || savingCounting}
              onCheckedChange={handleCounting}
              aria-label="Count this workspace as a real customer"
            />
            <span className="text-sm">
              <span className="block font-medium">{account.countsAsReal ? "Real customer" : "Testing workspace"}</span>
              <span className="block text-xs text-muted-foreground">
                {!account.canChangeCounting
                  ? "Super admin accounts are always testing"
                  : account.countsAsReal
                    ? "Counted in every platform number"
                    : `Left out of every count${account.excludedFromCountsAt ? ` since ${formatDate(account.excludedFromCountsAt)}` : ""}`}
              </span>
            </span>
          </label>
        </div>
      </Panel>

      <StatStrip
        items={[
          {
            label: "Paid so far",
            value: formatInr(billing.totalPaid),
            hint: billing.totalRefunded ? `${formatInr(billing.totalRefunded)} refunded` : `${formatNumber(billing.payments.length)} payments`,
            icon: IndianRupee,
          },
          {
            label: "Chatbots",
            value: formatNumber(usage.chatbots),
            hint: `${formatNumber(usage.activeChatbots)} active · ${formatNumber(usage.knowledgeSources)} knowledge sources`,
            icon: Bot,
          },
          {
            label: "Conversations",
            value: formatNumber(usage.conversations),
            hint: `${formatNumber(usage.conversations30)} in the last 30 days`,
            icon: MessagesSquare,
          },
          {
            label: "Messages",
            value: formatNumber(usage.messages),
            hint: `${formatNumber(usage.messages30)} in the last 30 days`,
            icon: Users,
          },
          {
            label: "Leads",
            value: formatNumber(usage.leads),
            hint: `Last chat ${formatRelative(usage.lastChatAt)}`,
            icon: Target,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Account">
          <DetailList
            items={[
              { label: "Name", value: account.name || "—" },
              { label: "Email", value: account.email },
              ...(account.pendingEmail ? [{ label: "Email change pending", value: account.pendingEmail }] : []),
              { label: "Business", value: account.organizationName || subscription.tradeName || "—" },
              { label: "Joined", value: formatDate(account.createdAt) },
              { label: "Last sign-in", value: formatRelative(activity.lastLoginAt) },
              { label: "Sign-ins, 30 days", value: formatNumber(activity.logins30) },
              { label: "Failed sign-ins, 30 days", value: formatNumber(activity.failedLogins30) },
              { label: "Locked", value: account.lockedNow ? `Until ${formatDate(account.lockedUntil)}` : "No" },
              ...(account.isSuspended
                ? [
                    { label: "Suspended", value: formatDate(account.suspendedAt) },
                    { label: "Reason", value: account.suspensionReason || "—" },
                  ]
                : []),
            ]}
          />
        </Panel>

        <Panel title="Plan and billing">
          <DetailList
            items={[
              { label: "Plan in use", value: toTitle(subscription.effectivePlan || "FREE") },
              { label: "Billed plan", value: toTitle(subscription.billingPlan || "FREE") },
              { label: "Subscription", value: subscription.status ? toTitle(subscription.status) : "None" },
              { label: "Period", value: subscription.currentPeriodEnd ? `${formatDate(subscription.currentPeriodStart)} to ${formatDate(subscription.currentPeriodEnd)}` : "—" },
              { label: "Paid through Razorpay", value: subscription.hasRealPayment ? "Yes" : "No" },
              { label: "Free trial used", value: account.trialUsedAt ? formatDate(account.trialUsedAt) : "No" },
              { label: "Invoices", value: formatNumber(billing.invoices) },
              { label: "Billing country", value: [subscription.billingState, subscription.billingCountry].filter(Boolean).join(", ") || "—" },
              { label: "GSTIN", value: subscription.gstin || "—" },
            ]}
          />
        </Panel>

        <Panel title="How they use it">
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Conversations</p>
              {usage.conversationsByStatus.length ? (
                <DistributionBar
                  items={usage.conversationsByStatus.map((row) => ({ key: row.status, label: toTitle(row.status), value: row.count }))}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No conversations yet.</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground">Messages</p>
              {usage.messagesBySender.length ? (
                <DistributionBar
                  items={usage.messagesBySender.map((row, index) => ({
                    key: row.sender,
                    label: SENDER_LABELS[row.sender] || toTitle(row.sender),
                    value: row.count,
                    tone: (["blue", "violet", "emerald", "amber"] as const)[index % 4],
                  }))}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No messages yet.</p>
              )}
            </div>
            <DetailList
              items={[
                {
                  label: "Average rating",
                  value: usage.averageRating !== null ? `${usage.averageRating.toFixed(1)} of 5 (${formatNumber(usage.ratedConversations)} rated)` : "No ratings",
                },
                { label: "Unanswered questions", value: formatNumber(usage.unansweredQuestions) },
                { label: "Workflows", value: formatNumber(usage.workflows) },
                { label: "Support tickets", value: formatNumber(usage.supportTickets) },
              ]}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Chatbots" description="Each chatbot with its setup and how much it is used." flush>
        {!chatbots.length ? (
          <EmptyState title="No chatbots yet" description="This workspace has not made a chatbot." />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Chatbot</TH>
                <TH>Setup</TH>
                <TH className="text-right">Conversations</TH>
                <TH className="text-right">Knowledge</TH>
                <TH className="text-right">Leads</TH>
                <TH>Last chat</TH>
                <TH>Status</TH>
              </tr>
            </THead>
            <TBody>
              {chatbots.map((chatbot) => (
                <TR key={chatbot.id}>
                  <TD>
                    <p className="font-medium">{chatbot.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {chatbot.websiteUrl || chatbot.domains[0] || "No website set"}
                      {chatbot.domains.length > 1 ? ` +${chatbot.domains.length - 1} more` : ""}
                    </p>
                  </TD>
                  <TD className="text-xs text-muted-foreground">
                    {[
                      chatbot.aiEnabled ? `AI on (${chatbot.aiModel})` : "AI off",
                      toTitle(chatbot.mode),
                      chatbot.woocommerceEnabled ? "WooCommerce" : null,
                      chatbot.syncNewPages ? "WordPress sync" : null,
                      chatbot.actionsPilot ? "Store actions" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </TD>
                  <TD className="text-right tabular-nums">{formatNumber(chatbot._count.conversations)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(chatbot._count.knowledgeBase)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(chatbot._count.leads)}</TD>
                  <TD className="whitespace-nowrap text-muted-foreground">{formatRelative(chatbot.lastChatAt)}</TD>
                  <TD>
                    <StatusBadge status={chatbot.isActive ? "ACTIVE" : "PAUSED"} label={chatbot.isActive ? "Live" : "Paused"} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Recent conversations" description="Visitor names and emails are not shown here." flush>
          {!recentConversations.length ? (
            <EmptyState title="No conversations yet" description="Chats on their website will show here." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Chatbot</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Messages</TH>
                  <TH className="text-right">Last message</TH>
                </tr>
              </THead>
              <TBody>
                {recentConversations.map((conversation) => (
                  <TR key={conversation.id}>
                    <TD>
                      <p className="truncate font-medium">{conversation.chatbotName}</p>
                      <p className="text-xs text-muted-foreground">
                        Started {formatDate(conversation.createdAt)}
                        {conversation.handedOff ? " · went to a person" : ""}
                        {conversation.rating ? ` · rated ${conversation.rating}/5` : ""}
                      </p>
                    </TD>
                    <TD>
                      <StatusBadge status={conversation.status} />
                    </TD>
                    <TD className="text-right tabular-nums">{formatNumber(conversation.messages)}</TD>
                    <TD className="whitespace-nowrap text-right text-muted-foreground">{formatRelative(conversation.updatedAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>

        <Panel title="Leads" description={`${formatNumber(usage.leads)} captured in total`}>
          {usage.leadsByStatus.length ? (
            <DistributionBar items={usage.leadsByStatus.map((row) => ({ key: row.status, label: toTitle(row.status), value: row.count }))} />
          ) : (
            <p className="text-sm text-muted-foreground">No leads yet.</p>
          )}
          {recentLeads.length ? (
            <ul className="mt-4 divide-y divide-border">
              {recentLeads.map((lead) => (
                <li key={lead.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {lead.chatbotName} · {toTitle(lead.source)}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={lead.status} />
                    <span className="text-xs text-muted-foreground">{formatRelative(lead.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Payments" description="Captured through Razorpay" flush>
          {!billing.payments.length && !billing.refunds.length ? (
            <EmptyState title="No payments yet" description="Payments from this workspace will show here." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Plan</TH>
                  <TH>Period</TH>
                  <TH className="text-right">Amount</TH>
                  <TH className="text-right">Paid</TH>
                </tr>
              </THead>
              <TBody>
                {billing.payments.map((payment) => (
                  <TR key={payment.id}>
                    <TD>
                      <p className="font-medium">{toTitle(payment.plan)}</p>
                      <p className="truncate text-xs text-muted-foreground">{payment.razorpayPaymentId}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-muted-foreground">
                      {formatDate(payment.periodStart)} to {formatDate(payment.periodEnd)}
                    </TD>
                    <TD className="text-right font-medium tabular-nums">{formatInr(payment.amount)}</TD>
                    <TD className="whitespace-nowrap text-right text-muted-foreground">{formatDate(payment.createdAt)}</TD>
                  </TR>
                ))}
                {billing.refunds.map((refund) => (
                  <TR key={refund.id}>
                    <TD>
                      <p className="font-medium">Refund</p>
                      <p className="text-xs text-muted-foreground">{refund.creditNoteNumber || toTitle(refund.status)}</p>
                    </TD>
                    <TD className="text-muted-foreground">{toTitle(refund.status)}</TD>
                    <TD className="text-right font-medium tabular-nums">-{formatInr(refund.amount)}</TD>
                    <TD className="whitespace-nowrap text-right text-muted-foreground">{formatDate(refund.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>

        <Panel
          title="Support tickets"
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/super-admin/tickets">Support desk</Link>
            </Button>
          }
          flush
        >
          {!tickets.length ? (
            <EmptyState title="No tickets" description="This workspace has not asked for help." />
          ) : (
            <ul className="divide-y divide-border">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{ticket.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {toTitle(ticket.category)} · {toTitle(ticket.priority)} priority · opened {formatDate(ticket.createdAt)}
                    </span>
                  </span>
                  <StatusBadge status={ticket.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {activity.usageAlerts.length ? (
        <Panel title="Usage warnings sent" description="Plan limit warnings this workspace has received.">
          <DetailList
            items={activity.usageAlerts.map((alert) => ({
              label: `${toTitle(alert.meter)} at ${alert.threshold}%`,
              value: `${alert.period} · ${formatDate(alert.createdAt)}`,
            }))}
          />
        </Panel>
      ) : null}
    </SuperAdminLayout>
  );
}
