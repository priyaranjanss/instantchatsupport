"use client";

import { alertDialog } from "@/components/ui/app-dialog";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Gauge, ShieldCheck, Sparkles } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, Panel, StatusBadge } from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";
import { CHATBOT_NAME_MAX_LENGTH } from "@/lib/chatbot-defaults";
import { WooCommerceSettings, wooSettingsProblem } from "@/components/dashboard/woocommerce-settings";

const RESPONSE_STYLES = [
  {
    key: "strict",
    icon: ShieldCheck,
    title: "Strict",
    desc: "Uses ONLY the knowledge base. Says \"I don't know\" if no info is found.",
  },
  {
    key: "balanced",
    icon: Gauge,
    title: "Balanced",
    desc: "Prioritizes knowledge base but can chat about general topics. (Recommended)",
  },
  {
    key: "creative",
    icon: Sparkles,
    title: "Creative",
    desc: "Uses knowledge flexibly, adds commentary, and chats creatively.",
  },
] as const;

export default function ChatbotSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.id as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [initialChatbot, setInitialChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hasChanges = () => {
    return JSON.stringify(chatbot) !== JSON.stringify(initialChatbot);
  };

  useEffect(() => {
    fetchChatbot();
  }, []);

  const fetchChatbot = async () => {
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "GET",
      });

      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          router.push("/dashboard/chatbots");
          return;
        }
        throw new Error("Failed to fetch chatbot");
      }

      const data = await res.json();
      setChatbot({
        ...data,
        responseStyle: data.responseStyle || "balanced",
      });
      setInitialChatbot({
        ...data,
        responseStyle: data.responseStyle || "balanced",
      });
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      router.push("/dashboard/chatbots");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!hasChanges()) return;
    const storeProblem = wooSettingsProblem(chatbot, initialChatbot);
    if (storeProblem) {
      void alertDialog({ title: "Store details missing", description: storeProblem, tone: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chatbot),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to save settings!");
      }
      const saved = await res.json().catch(() => null);
      const next = saved
        ? { ...chatbot, storeApiPassword: "", storeApiPasswordSet: !!saved.storeApiPasswordSet, storeBaseUrl: saved.storeBaseUrl ?? chatbot.storeBaseUrl }
        : { ...chatbot };
      setChatbot(next);
      setInitialChatbot(next);
      void alertDialog({ title: "Success", description: "Settings saved successfully!", tone: "success" });
    } catch (error) {
      console.error("Save error:", error);
      const description = error instanceof Error && error.message ? error.message : "Failed to save settings!";
      void alertDialog({ title: "Something went wrong", description, tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch(`/api/chatbots/${chatbotId}`, {
        method: "DELETE",
      });
      router.push("/dashboard/chatbots");
    } catch (error) {
      console.error("Delete chatbot error:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to delete chatbot", tone: "error" });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout title="Chatbot settings" backHref="/dashboard/chatbots">
          <LoadingSpinner label="Loading settings…" />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  if (!chatbot && !loading) return null;

  const changed = hasChanges();

  return (
    <PremiumProtection>
      <DashboardLayout
        title={initialChatbot?.name || "Chatbot settings"}
        backHref="/dashboard/chatbots"
        meta={<StatusBadge status={initialChatbot?.isActive ? "ACTIVE" : "PAUSED"} />}
        description={initialChatbot?.websiteUrl || "Runs on any domain"}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/dashboard/training/${chatbotId}`}>Knowledge base</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/dashboard/integrations/${chatbotId}`}>Install</Link>
            </Button>
            <Button onClick={handleSave} disabled={!changed || saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-4 space-y-3">
              <div className="console-panel p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                    {(chatbot.name || "?").trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{chatbot.name || "Untitled"}</p>
                    <p className="truncate text-xs text-muted-foreground">{chatbot.isActive ? "Live" : "Paused"}</p>
                  </div>
                </div>
                {changed ? (
                  <p className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-xs font-medium text-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                    Unsaved changes
                  </p>
                ) : null}
              </div>
              <nav aria-label="Settings sections">
                <ul className="space-y-0.5 text-sm">
                  {[
                    ["general", "General"],
                    ["behavior", "AI behavior"],
                    ["store", "Your store"],
                    ["danger", "Delete chatbot"],
                  ].map(([id, label]) => (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        className="block rounded-md px-2.5 py-1.5 text-muted-foreground hover:bg-white hover:text-foreground"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>

          <div className="space-y-4">
            <Panel title="General" description="How the chatbot introduces itself and where it can run.">
              <div id="general" className="scroll-mt-6 space-y-5">
                <Field label="Name" htmlFor="name">
                  <Input
                    id="name"
                    value={chatbot.name}
                    maxLength={CHATBOT_NAME_MAX_LENGTH}
                    onChange={(e) => setChatbot({ ...chatbot, name: e.target.value })}
                  />
                </Field>
                <Field label="Welcome message" htmlFor="welcome" hint="The first message visitors see.">
                  <Textarea
                    id="welcome"
                    rows={3}
                    value={chatbot.welcomeMessage || ""}
                    onChange={(e) => setChatbot({ ...chatbot, welcomeMessage: e.target.value })}
                  />
                </Field>
                <Field label="Website" htmlFor="websiteUrl" hint="Your site, e.g. example.com (subdomains included). Leave empty to allow the widget on any site.">
                  <Input
                    id="websiteUrl"
                    type="text"
                    inputMode="url"
                    autoComplete="off"
                    placeholder="example.com"
                    value={chatbot.websiteUrl || ""}
                    onChange={(e) => setChatbot({ ...chatbot, websiteUrl: e.target.value.trim() || null })}
                  />
                </Field>
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
                  <div>
                    <Label htmlFor="active">Chatbot is live</Label>
                    <p className="mt-1 text-xs text-muted-foreground">Paused chatbots hide the widget on your site.</p>
                  </div>
                  <Switch
                    id="active"
                    checked={chatbot.isActive}
                    onCheckedChange={(checked) => setChatbot({ ...chatbot, isActive: checked })}
                  />
                </div>
              </div>
            </Panel>

            <Panel title="AI behavior" description="Control when and how the AI answers.">
              <div id="behavior" className="scroll-mt-6 space-y-5">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
                  <div>
                    <Label htmlFor="aiEnabled">AI replies</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      When off, every conversation waits for a person in the inbox.
                    </p>
                  </div>
                  <Switch
                    id="aiEnabled"
                    checked={chatbot.aiEnabled}
                    onCheckedChange={(checked) => setChatbot({ ...chatbot, aiEnabled: checked })}
                  />
                </div>

                <fieldset>
                  <legend className="text-sm font-medium">Response style</legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {RESPONSE_STYLES.map((style) => {
                      const active = chatbot.responseStyle === style.key;
                      const Icon = style.icon;
                      return (
                        <label
                          key={style.key}
                          className={cn(
                            "cursor-pointer rounded-lg border p-3 transition-colors",
                            active ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500" : "border-border hover:border-slate-300"
                          )}
                        >
                          <input
                            type="radio"
                            name="responseStyle"
                            value={style.key}
                            checked={active}
                            onChange={() => setChatbot({ ...chatbot, responseStyle: style.key })}
                            className="sr-only"
                          />
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <Icon className={cn("h-4 w-4", active ? "text-blue-600" : "text-muted-foreground")} />
                            {style.title}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">{style.desc}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <Field
                  label="Instructions"
                  htmlFor="instructions"
                  hint="Tone, rules and anything the AI should always or never do."
                >
                  <Textarea
                    id="instructions"
                    rows={6}
                    value={chatbot.aiInstructions || ""}
                    onChange={(e) => setChatbot({ ...chatbot, aiInstructions: e.target.value })}
                  />
                </Field>
              </div>
            </Panel>

            <WooCommerceSettings
              chatbotId={chatbotId}
              value={chatbot}
              onChange={(patch) => setChatbot((prev: any) => ({ ...prev, ...patch }))}
            />

            <Panel title="Delete chatbot" className="border-red-200">
              <div id="danger" className="flex scroll-mt-6 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  Permanently removes the chatbot, its conversations, knowledge and install code.
                </p>
                <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="destructive-outline">Delete chatbot</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Delete {chatbot.name}?</DialogTitle>
                      <DialogDescription>
                        All conversations, knowledge sources and integrations for this chatbot will be erased. This
                        cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                        {deleting ? "Deleting…" : "Delete permanently"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </Panel>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
