"use client";

import { useCallback, useEffect, useState } from "react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingRows, Panel } from "@/components/console/page";

type PilotBot = { id: string; name: string; websiteUrl: string | null; user: { email: string } | null };

export default function ActionsPilotPage() {
  const [bots, setBots] = useState<PilotBot[] | null>(null);
  const [chatbotId, setChatbotId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/super-admin/actions-pilot", { cache: "no-store" });
    setBots(res.ok ? (await res.json()).chatbots : []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const set = async (id: string, enabled: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/super-admin/actions-pilot", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatbotId: id, enabled }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not save");
      if (enabled) setChatbotId("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SuperAdminLayout
      title="Store actions pilot"
      description="Chatbots that may use store actions. Owners still switch each action on and approve every change."
    >
      <Panel>
        <div className="flex flex-wrap gap-2">
          <Input className="max-w-sm" placeholder="Chatbot ID" value={chatbotId} onChange={(e) => setChatbotId(e.target.value)} />
          <Button onClick={() => set(chatbotId.trim(), true)} disabled={busy || !chatbotId.trim()}>
            Add to pilot
          </Button>
        </div>
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
      </Panel>
      <Panel flush className="mt-4">
        {!bots ? (
          <LoadingRows rows={3} />
        ) : bots.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No chatbots in the pilot.</p>
        ) : (
          <ul className="divide-y divide-border">
            {bots.map((bot) => (
              <li key={bot.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{bot.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {bot.user?.email} · {bot.websiteUrl || "no website"} · {bot.id}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => set(bot.id, false)} disabled={busy}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </SuperAdminLayout>
  );
}
