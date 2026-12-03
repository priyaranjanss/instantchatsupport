/** Starts the ticket request early (from the bell) so the detail page can reuse it. */
const cache = new Map<string, { at: number; promise: Promise<Record<string, unknown> | null> }>();
const KEEP_MS = 20_000;

export function loadVisitorTicket(chatbotId: string, ticketId: string) {
  const key = `${chatbotId}:${ticketId}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.promise;
  const promise = fetch(`/api/chatbots/${chatbotId}/tickets/${ticketId}`, { credentials: "same-origin" })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  cache.set(key, { at: Date.now(), promise });
  return promise;
}
