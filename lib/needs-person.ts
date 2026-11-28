/** A chat is waiting for a person until an agent takes it over, resolves it, or closes it. */
export function conversationNeedsPerson(row: {
  status?: string | null;
  aiEnabled?: boolean | null;
  assignedAgentId?: string | null;
}): boolean {
  if (row.status === "RESOLVED" || row.status === "CLOSED") return false;
  if (row.status === "WAITING_FOR_HUMAN") return true;
  // Older handoffs were stored as in progress with the AI off and nobody assigned.
  return row.aiEnabled === false && !row.assignedAgentId;
}
