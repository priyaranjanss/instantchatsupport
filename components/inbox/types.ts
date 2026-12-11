import { Archive, CheckCircle2, Clock3, Hand, Inbox, Layers } from "lucide-react";

export type InboxQueue = "open" | "human" | "waiting" | "resolved" | "closed" | "all";
export type InboxSort = "recent" | "oldest" | "newest";

export interface InboxConversation {
  id: string;
  chatbotId: string;
  visitorName?: string | null;
  visitorEmail?: string | null;
  status: string;
  priority: string;
  aiEnabled: boolean;
  assignedAgentId?: string | null;
  handoffReason?: string | null;
  handoffSummary?: string | null;
  isResolved?: boolean;
  notes?: string | null;
  tags?: string[];
  rating?: number | null;
  createdAt: string;
  updatedAt: string;
  lastSeenAt?: string | null;
  agentReadAt?: string | null;
  chatbot?: { id: string; name: string; websiteUrl?: string | null } | null;
  lead?: { id: string; status: string } | null;
  messages?: Array<{ content?: string; sender?: string; createdAt?: string; fileName?: string | null }>;
  _count?: { messages?: number };
}

export interface InboxFilters {
  queue: InboxQueue;
  chatbotId: string;
  priority: string;
  sort: InboxSort;
  q: string;
}

export const DEFAULT_FILTERS: InboxFilters = { queue: "open", chatbotId: "", priority: "", sort: "recent", q: "" };

export const QUEUES: Array<{ id: InboxQueue; label: string; hint: string; icon: typeof Inbox }> = [
  { id: "open", label: "Open", hint: "Active chats", icon: Inbox },
  { id: "human", label: "Needs a person", hint: "Asked for a person", icon: Hand },
  { id: "waiting", label: "Waiting on visitor", hint: "Awaiting a reply", icon: Clock3 },
  { id: "resolved", label: "Resolved", hint: "Answered", icon: CheckCircle2 },
  { id: "closed", label: "Closed", hint: "Archived", icon: Archive },
  { id: "all", label: "All conversations", hint: "Everything", icon: Layers },
];

export const STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "WAITING_FOR_HUMAN", label: "Needs a person" },
  { value: "WAITING_CUSTOMER", label: "Waiting on visitor" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

export const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

export const SORT_OPTIONS: Array<{ value: InboxSort; label: string }> = [
  { value: "recent", label: "Latest activity" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest activity" },
];

export const visitorName = (c?: Pick<InboxConversation, "visitorName" | "visitorEmail"> | null) =>
  c?.visitorName || c?.visitorEmail || "Anonymous visitor";

/** Online if the widget pinged recently (heartbeat) or the chat moved in the last two minutes. */
export const isOnline = (c: Pick<InboxConversation, "lastSeenAt" | "updatedAt">) => {
  const reference = c.lastSeenAt || c.updatedAt;
  const windowMinutes = c.lastSeenAt ? 3 : 2;
  return (Date.now() - new Date(reference).getTime()) / 60000 < windowMinutes;
};

export const isClosedStatus = (status?: string) => status === "RESOLVED" || status === "CLOSED";

/** A visitor reply the agent has not opened since it arrived. */
export const isUnread = (conversation: InboxConversation) => {
  const last = conversation.messages?.[0];
  if (!last || last.sender !== "USER" || !last.createdAt) return false;
  if (!conversation.agentReadAt) return true;
  return new Date(last.createdAt).getTime() > new Date(conversation.agentReadAt).getTime();
};
