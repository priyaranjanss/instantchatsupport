"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Code2, Plug, ShoppingBag } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, LoadingRows, Panel, SearchField, StatusBadge, Toolbar } from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";

export default function IntegrationsPage() {
  const router = useRouter();
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchChatbots();
  }, []);

  const fetchChatbots = async () => {
    try {
      const res = await fetch("/api/chatbots");

      if (res.ok) {
        const data = await res.json();
        setChatbots(data);
      }
    } catch (error) {
      console.error("Error fetching chatbots:", error);
    } finally {
      setLoading(false);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "Any domain";
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const filteredChatbots = chatbots.filter(
    (chatbot) =>
      chatbot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chatbot.websiteUrl && chatbot.websiteUrl.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Install & integrations"
        description="Get the embed code, WordPress plugin or store connection for each chatbot."
      >
        <section className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
          {[
            { icon: Code2, title: "Website embed", body: "One script tag before </body>. Works on any site or framework." },
            { icon: Plug, title: "WordPress plugin", body: "Download a plugin pre-configured for the chatbot and activate it." },
            { icon: ShoppingBag, title: "WooCommerce", body: "Let the assistant look up products and orders from your store." },
          ].map((item) => (
            <div key={item.title} className="flex gap-3 bg-white px-4 py-3.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{item.body}</p>
              </div>
            </div>
          ))}
        </section>

        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search chatbots" />
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={3} />
          ) : filteredChatbots.length === 0 ? (
            <EmptyState
              title={chatbots.length === 0 ? "No chatbots yet" : "No chatbots match"}
              description={chatbots.length === 0 ? "Create a chatbot to get its install code." : "Try a different search."}
              action={
                chatbots.length === 0 ? (
                  <Button onClick={() => router.push("/dashboard/chatbots")}>Create chatbot</Button>
                ) : undefined
              }
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Chatbot</TH>
                  <TH>Domain</TH>
                  <TH>Status</TH>
                  <TH className="text-right">
                    <span className="sr-only">Actions</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {filteredChatbots.map((chatbot) => (
                  <TR key={chatbot.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                          {chatbot.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate font-medium">{chatbot.name}</span>
                      </div>
                    </TD>
                    <TD className="text-muted-foreground">{websiteHost(chatbot.websiteUrl)}</TD>
                    <TD>
                      <StatusBadge status={chatbot.isActive ? "ACTIVE" : "PAUSED"} />
                    </TD>
                    <TD className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/integrations/${chatbot.id}`}>Get install code</Link>
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
