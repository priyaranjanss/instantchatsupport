"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Lead } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DetailList, Field, formatDate } from "@/components/console/page";
import { StageSelect } from "@/components/leads/lead-stage";
import { formatLeadValue } from "@/components/leads/lead-kpi-cards";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

interface LeadDetailPanelProps {
  lead: Lead | null;
  conversationMessages: any[];
  onUpdateLead: (updates: Partial<Lead>) => Promise<void>;
  onDeleteLead: () => Promise<void>;
  onCloseMobile?: () => void;
  onClose?: () => void;
}

export function LeadDetailPanel({
  lead,
  conversationMessages,
  onUpdateLead,
  onDeleteLead,
  onCloseMobile,
  onClose,
}: LeadDetailPanelProps) {
  const [notesInput, setNotesInput] = useState(lead?.notes || "");
  const [valueInput, setValueInput] = useState(lead?.value ? String(lead.value) : "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNotesInput(lead?.notes || "");
    setValueInput(lead?.value ? String(lead.value) : "");
  }, [lead]);

  if (!lead) return null;

  const close = onClose ?? onCloseMobile;

  const save = async () => {
    setSaving(true);
    try {
      const numeric = valueInput ? parseFloat(valueInput) : undefined;
      await onUpdateLead({ notes: notesInput, value: Number.isNaN(numeric as number) ? lead.value : numeric });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold">{lead.name}</h2>
            {lead.tags?.includes("auto-captured") ? <Badge variant="primary">Captured by AI</Badge> : null}
          </div>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {[lead.position, lead.company].filter(Boolean).join(" at ") || "No company listed"}
          </p>
        </div>
        {close ? (
          <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Close">
            <X />
          </Button>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
        <div className="bg-white px-5 py-3">
          <label htmlFor="lead-stage" className="text-xs text-muted-foreground">
            Stage
          </label>
          <StageSelect
            id="lead-stage"
            label="Stage"
            value={lead.status}
            onChange={(value) => onUpdateLead({ status: value })}
            className="mt-1.5 w-40"
          />
        </div>
        <div className="bg-white px-5 py-3">
          <p className="text-xs text-muted-foreground">Value · probability</p>
          <p className="mt-2 text-sm font-medium tabular-nums">
            {lead.value ? formatLeadValue(lead.value) : "—"} · {lead.probability ? `${lead.probability}%` : "—"}
          </p>
        </div>
      </div>

      <Tabs defaultValue="details" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="px-5">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="chat">Conversation</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="scroll-thin mt-0 min-h-0 flex-1 overflow-y-auto p-5">
          <DetailList
            items={[
              {
                label: "Email",
                value: lead.email ? (
                  <a href={`mailto:${lead.email}`} className="text-primary hover:underline">
                    {lead.email}
                  </a>
                ) : (
                  "—"
                ),
              },
              {
                label: "Phone",
                value: lead.phone ? (
                  <a href={`tel:${lead.phone}`} className="text-primary hover:underline">
                    {lead.phone}
                  </a>
                ) : (
                  "—"
                ),
              },
              { label: "Company", value: lead.company || "—" },
              { label: "Role", value: lead.position || "—" },
              { label: "Source", value: lead.source || "Chatbot" },
              { label: "Chatbot", value: lead.chatbot?.name || "—" },
              { label: "Added", value: formatDate(lead.createdAt) },
              { label: "Updated", value: formatDate(lead.updatedAt) },
            ]}
          />
          {lead.interests?.length ? (
            <div className="mt-6">
              <p className="text-xs text-muted-foreground">Interests</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lead.interests.map((interest) => (
                  <Badge key={interest} variant="outline">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
          {lead.keyInformation ? (
            <div className="mt-6 rounded-md bg-muted/50 p-4">
              <p className="text-xs font-medium text-muted-foreground">AI summary</p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6">{lead.keyInformation}</p>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="notes" className="scroll-thin mt-0 min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <Field label="Deal value (USD)" htmlFor="lead-value">
            <Input
              id="lead-value"
              type="number"
              min={0}
              value={valueInput}
              onChange={(event) => setValueInput(event.target.value)}
            />
          </Field>
          <Field label="Notes" htmlFor="lead-notes">
            <Textarea
              id="lead-notes"
              rows={8}
              value={notesInput}
              onChange={(event) => setNotesInput(event.target.value)}
            />
          </Field>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </TabsContent>

        <TabsContent value="chat" className="scroll-thin mt-0 min-h-0 flex-1 overflow-y-auto">
          {lead.conversation?.id ? (
            <div className="flex items-center justify-between border-b border-border px-5 py-2.5">
              <p className="text-xs text-muted-foreground">{conversationMessages.length} messages</p>
              <Button asChild variant="ghost" size="sm">
                <Link href={`/dashboard/conversations?id=${lead.conversation.id}`}>Open in inbox</Link>
              </Button>
            </div>
          ) : null}
          <SlackMessageThread
            messages={conversationMessages.map((msg: any): SlackChatMessage => {
              const isUser = msg.sender === "USER";
              return {
                id: msg.id,
                content: msg.content,
                createdAt: msg.createdAt,
                role: isUser ? "visitor" : msg.sender === "AGENT" ? "agent" : "bot",
                author: isUser ? lead.name || "Visitor" : msg.sender === "AGENT" ? "Agent" : "AI assistant",
              };
            })}
            empty={<p className="px-5 py-10 text-center text-sm text-muted-foreground">No conversation recorded for this lead.</p>}
          />
        </TabsContent>
      </Tabs>

      <footer className="flex justify-end border-t border-border px-5 py-3">
        <Button variant="destructive-outline" size="sm" onClick={onDeleteLead}>
          Delete lead
        </Button>
      </footer>
    </div>
  );
}
