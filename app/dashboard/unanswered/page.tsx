"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingRows, Panel, formatRelative } from "@/components/console/page";

type Question = {
  id: string;
  chatbotId: string;
  chatbotName: string;
  question: string;
  count: number;
  lastAskedAt: string;
  conversationId: string | null;
};

/**
 * Questions visitors asked that the knowledge base could not answer, most asked
 * first. Answer one once and the bot gives that answer from then on.
 */
export default function UnansweredPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/unanswered", { cache: "no-store" });
      if (response.ok) setQuestions((await response.json()).questions || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const answer = async (question: Question) => {
    const text = (drafts[question.id] || "").trim();
    if (!text) return;
    setBusy(question.id);
    setError(null);
    try {
      const response = await fetch(`/api/chatbots/${encodeURIComponent(question.chatbotId)}/teach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unansweredId: question.id, answer: text }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not save the answer");
      }
      setQuestions((list) => list.filter((q) => q.id !== question.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the answer");
    } finally {
      setBusy(null);
    }
  };

  const dismiss = async (question: Question) => {
    setBusy(question.id);
    try {
      await fetch("/api/unanswered", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: question.id }),
      });
      setQuestions((list) => list.filter((q) => q.id !== question.id));
    } finally {
      setBusy(null);
    }
  };

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Unanswered questions"
        description="What visitors asked that your knowledge base could not answer. Answer once and the bot uses it from then on."
      >
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {loading ? (
          <Panel flush>
            <LoadingRows rows={4} />
          </Panel>
        ) : questions.length === 0 ? (
          <Panel>
            <EmptyState
              title="Nothing waiting"
              description="When a visitor asks something your knowledge base does not cover, it appears here."
            />
          </Panel>
        ) : (
          <ul className="space-y-3">
            {questions.map((question) => (
              <li key={question.id} className="console-panel p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 font-medium">{question.question}</p>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                    Asked {question.count === 1 ? "once" : `${question.count} times`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {question.chatbotName ? `${question.chatbotName} · ` : ""}last asked {formatRelative(question.lastAskedAt)}
                  {question.conversationId ? (
                    <>
                      {" · "}
                      <a className="underline underline-offset-2" href={`/dashboard/conversations?id=${encodeURIComponent(question.conversationId)}`}>
                        open the chat
                      </a>
                    </>
                  ) : null}
                </p>
                <label className="sr-only" htmlFor={`answer-${question.id}`}>
                  Answer
                </label>
                <textarea
                  id={`answer-${question.id}`}
                  className="mt-3 w-full rounded-md border border-border bg-white px-3 py-2 text-sm"
                  rows={3}
                  placeholder="Type the answer the bot should give"
                  value={drafts[question.id] || ""}
                  onChange={(event) => setDrafts((all) => ({ ...all, [question.id]: event.target.value }))}
                />
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => answer(question)} disabled={busy === question.id || !(drafts[question.id] || "").trim()}>
                    {busy === question.id ? "Saving…" : "Save answer"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => dismiss(question)} disabled={busy === question.id}>
                    Not for the bot
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}
