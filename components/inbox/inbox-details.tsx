"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { Avatar, formatNumber, formatRelative, toTitle } from "@/components/console/page";
import { statusTone } from "@/components/console/tones";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, isOnline, visitorName, type InboxConversation } from "@/components/inbox/types";

function Card({ title, action, className, children }: { title?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-border bg-white p-4", className)}>
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted-foreground">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="native-select h-9 text-sm">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 truncate text-sm font-medium">{value}</p>
    </div>
  );
}

export function InboxDetails({
  conversation,
  notes,
  onNotes,
  savingNotes,
  onSaveNotes,
  onUpdate,
  onClose,
}: {
  conversation: InboxConversation;
  notes: string;
  onNotes: (value: string) => void;
  savingNotes: boolean;
  onSaveNotes: () => void;
  onUpdate: (patch: Partial<InboxConversation>) => void;
  onClose?: () => void;
}) {
  const name = visitorName(conversation);
  const online = isOnline(conversation);
  const leadTone = conversation.lead ? statusTone(conversation.lead.status) : null;
  const notesChanged = (conversation.notes || "") !== notes;
  const started = new Date(conversation.createdAt);

  return (
    <aside aria-label="Conversation details" className="flex min-h-0 flex-1 flex-col bg-slate-50/70">
      {/* Header matches the conversation header height */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-white px-4">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to conversation"
            className="-ml-1 grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : null}
        <div className="min-w-0">
          <p className="text-sm font-semibold">Details</p>
          <p className="truncate text-xs text-muted-foreground">Conversation with {name}</p>
        </div>
      </header>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid w-full max-w-2xl gap-3 p-4">
          {/* Visitor */}
          <Card>
            <div className="flex items-center gap-3">
              <span className="relative shrink-0">
                <Avatar name={name} className="h-12 w-12 text-sm" />
                {online ? <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{name}</p>
                {conversation.visitorEmail ? (
                  <a
                    href={`mailto:${conversation.visitorEmail}`}
                    className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-blue-700 hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{conversation.visitorEmail}</span>
                  </a>
                ) : null}
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {online ? <span className="font-medium text-emerald-700">Online now</span> : `Last active ${formatRelative(conversation.lastSeenAt || conversation.updatedAt)}`}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Handling */}
            <Card title="Handling">
              <div className="space-y-3">
                <SelectField
                  label="Status"
                  value={conversation.status}
                  options={STATUS_OPTIONS}
                  onChange={(value) => onUpdate({ status: value })}
                />
                <SelectField
                  label="Priority"
                  value={conversation.priority}
                  options={PRIORITY_OPTIONS}
                  onChange={(value) => onUpdate({ priority: value })}
                />
              </div>
            </Card>

            {/* Lead */}
            <Card
              title="Lead"
              action={
                conversation.lead ? (
                  <Link href="/dashboard/leads" className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-700 hover:underline">
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null
              }
            >
              {conversation.lead && leadTone ? (
                <div>
                  <span className="mb-1 block text-xs text-muted-foreground">Stage</span>
                  <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-sm font-medium", leadTone.badge)}>
                    <span aria-hidden className={cn("h-2 w-2 rounded-full", leadTone.dot)} />
                    {toTitle(conversation.lead.status)}
                  </span>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">Captured from this conversation. Change the stage in Leads.</p>
                </div>
              ) : (
                <p className="text-sm leading-6 text-muted-foreground">This visitor hasn&apos;t been captured as a lead yet.</p>
              )}
            </Card>
          </div>

          {/* Conversation facts */}
          <Card title="Conversation">
            <div className="grid grid-cols-3 gap-2">
              <Fact label="Chatbot" value={conversation.chatbot?.name || "—"} />
              <Fact
                label="Started"
                value={
                  <time dateTime={conversation.createdAt} title={started.toLocaleString()}>
                    {started.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </time>
                }
              />
              <Fact label="Messages" value={formatNumber(conversation._count?.messages)} />
            </div>
            {conversation.tags?.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
                {conversation.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
            <p className="mt-3 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Visitor rating</span>{" "}
              <span className="font-medium">{conversation.rating ? `${conversation.rating} / 5` : "Not submitted yet"}</span>
            </p>
          </Card>

          {/* Notes */}
          <Card title="Internal notes" action={<span className="text-[11px] text-muted-foreground">Only your team sees these</span>}>
            <textarea
              value={notes}
              onChange={(event) => onNotes(event.target.value)}
              rows={4}
              placeholder="Add context for your team…"
              aria-label="Internal notes"
              className="block w-full resize-none rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-blue-500 focus-visible:ring-1 focus-visible:ring-blue-500"
            />
            <div className="mt-2 flex justify-end">
              <Button size="sm" onClick={onSaveNotes} disabled={savingNotes || !notesChanged}>
                {savingNotes ? "Saving…" : notesChanged ? "Save notes" : "Saved"}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </aside>
  );
}
