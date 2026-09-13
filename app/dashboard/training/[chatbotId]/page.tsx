"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Save,
  ArrowLeft,
  FileText,
  Plus,
  Search,
  Filter,
  X,
  Sparkles,
  Bot,
  Brain,
  Trash2,
  Edit3,
  BookOpen,
  CheckCircle2,
  Settings,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function ChatbotKnowledgePage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([]);
  const [newKnowledge, setNewKnowledge] = useState({ title: "", content: "", category: "" });
  const [editingKnowledge, setEditingKnowledge] = useState<any>(null);
  const { guardAction } = useRequireSubscription();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    fetchChatbot();
    fetchKnowledge();
  }, []);

  const fetchChatbot = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        router.push("/dashboard/training");
        return;
      }

      const data = await res.json();
      setChatbot(data);
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      router.push("/dashboard/training");
    } finally {
      setLoading(false);
    }
  };

  const fetchKnowledge = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setKnowledgeEntries(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Knowledge fetch error:", error);
    }
  };

  const handleAddKnowledge = async () => {
    await guardAction(async () => {
      if (!newKnowledge.title || !newKnowledge.content) {
        alert("Please fill in title and content");
        return;
      }

      try {
        const token = localStorage.getItem("token");
        await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(newKnowledge),
        });
        setNewKnowledge({ title: "", content: "", category: "" });
        setShowAddForm(false);
        fetchKnowledge();
      } catch (error) {
        console.error("Add knowledge error:", error);
        alert("Failed to add knowledge entry");
      }
    });
  };

  const handleEditKnowledge = (entry: any) => {
    setEditingKnowledge({ ...entry });
  };

  const handleCancelEdit = () => {
    setEditingKnowledge(null);
  };

  const handleUpdateKnowledge = async () => {
    if (!editingKnowledge?.title || !editingKnowledge?.content) {
      alert("Please fill in title and content");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${editingKnowledge.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingKnowledge.title,
          content: editingKnowledge.content,
          category: editingKnowledge.category,
        }),
      });
      setEditingKnowledge(null);
      fetchKnowledge();
    } catch (error) {
      console.error("Update knowledge error:", error);
      alert("Failed to update knowledge entry");
    }
  };

  const handleDeleteKnowledge = async (entryId: string) => {
    if (!confirm("Delete this knowledge entry?")) return;

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${entryId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchKnowledge();
      setEditingKnowledge(null);
    } catch (error) {
      console.error("Delete knowledge error:", error);
    }
  };

  const categories = useMemo(() => {
    const cats = knowledgeEntries.map((entry) => entry.category).filter(Boolean);
    return ["all", ...Array.from(new Set(cats))];
  }, [knowledgeEntries]);

  const filteredEntries = useMemo(() => {
    return knowledgeEntries.filter((entry) => {
      const matchesSearch =
        entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.content.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "all" || entry.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [knowledgeEntries, searchQuery, selectedCategory]);

  const stats = useMemo(() => {
    const totalEntries = knowledgeEntries.length;
    const totalWords = knowledgeEntries.reduce(
      (sum, entry) => sum + (entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0),
      0
    );
    const categoriesCount = new Set(knowledgeEntries.map((e) => e.category).filter(Boolean)).size;

    return { totalEntries, totalWords, categoriesCount };
  }, [knowledgeEntries]);

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <LoadingSpinner icon={Brain} label="Loading AI Knowledge Workbench..." />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout
        title={`${chatbot?.name || "Chatbot"} Knowledge Base`}
        description={`Manage trained FAQs, company documentation, and custom datasets powering ${chatbot?.name || "this chatbot"}`}
      >
        <div className="space-y-4">
          {/* Executive Header Banner Card */}
          <div className="p-5 rounded-sm border border-border/80 bg-card shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <Button
                variant="outline"
                size="icon"
                onClick={() => router.push("/dashboard/training")}
                className="h-10 w-10 rounded-xl shrink-0 border-border hover:bg-muted text-muted-foreground hover:text-foreground"
                title="Back to Knowledge Bases"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>

              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-xs border border-white/10"
                style={{ backgroundColor: chatbot?.primaryColor || "#173D4D" }}
              >
                <Bot className="h-6 w-6" />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base font-extrabold text-foreground truncate">
                    {chatbot?.name || "Chatbot Knowledge"}
                  </h2>
                  <Badge
                    variant="outline"
                    className={`font-bold text-[10px] px-2.5 py-0.5 rounded-md flex items-center gap-1 ${
                      chatbot?.isActive
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        : "bg-muted text-muted-foreground border-border"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${chatbot?.isActive ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"}`} />
                    {chatbot?.isActive ? "ACTIVE BOT" : "INACTIVE"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground truncate">
                  <span className="font-semibold text-foreground/80">Dataset Manager</span>
                  <span>•</span>
                  <span className="flex items-center gap-1 truncate text-muted-foreground">
                    {chatbot?.websiteUrl ? chatbot.websiteUrl : "Global Assistant Domain"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/chatbots/${chatbotId}`)}
                className="h-9 px-3.5 text-xs font-bold border-border hover:bg-muted gap-1.5"
              >
                <Settings className="h-3.5 w-3.5 text-primary" />
                Bot Settings
              </Button>

              <Button
                onClick={() => setShowAddForm(true)}
                className="h-9 px-4 bg-primary hover:bg-primary/90 text-xs font-bold shadow-2xs gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Add Knowledge Entry
              </Button>
            </div>
          </div>

          {/* KPI Stat Header Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Entries</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <FileText className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.totalEntries}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Trained FAQs & topics</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Words</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-violet-500/15 text-violet-600 border border-violet-500/25 dark:bg-violet-500/25 dark:text-violet-400 dark:border-violet-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <BookOpen className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.totalWords.toLocaleString()}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Words in knowledge base</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categories</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <Filter className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.categoriesCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Organized topic tags</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vector Database</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 relative z-10">
                <CheckCircle2 className="h-5 w-5" /> 100% Synced
              </div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">AI embeddings updated</p>
            </div>
          </div>

          {/* Search & Category Filter Toolbar Card */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-sm border border-border bg-card shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search knowledge title or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-3 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "All Categories" : cat}
                  </option>
                ))}
              </select>

              {(searchQuery || selectedCategory !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="h-9 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>

          {/* Add Knowledge Modal Dialog */}
          {showAddForm && (
            <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-card border border-border rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                      <Plus className="h-4 w-4 text-primary" /> Add New Knowledge Entry
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Provide FAQ or information for {chatbot?.name} to learn.
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setShowAddForm(false)} className="h-8 w-8 rounded-lg">
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-bold text-foreground mb-1 block">Title *</Label>
                      <Input
                        placeholder="e.g. Return Policy, Pricing, Working Hours"
                        value={newKnowledge.title}
                        onChange={(e) => setNewKnowledge({ ...newKnowledge, title: e.target.value })}
                        className="text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-foreground mb-1 block">Category (Optional)</Label>
                      <Input
                        placeholder="e.g. FAQ, Policies, Pricing"
                        value={newKnowledge.category}
                        onChange={(e) => setNewKnowledge({ ...newKnowledge, category: e.target.value })}
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs font-bold text-foreground mb-1 block">Content *</Label>
                    <Textarea
                      rows={6}
                      placeholder="Add detailed information, questions, and answers for your chatbot to use..."
                      value={newKnowledge.content}
                      onChange={(e) => setNewKnowledge({ ...newKnowledge, content: e.target.value })}
                      className="text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1 font-semibold">
                      {newKnowledge.content.split(/\s+/).filter(Boolean).length} words typed
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-border">
                  <Button variant="outline" size="sm" onClick={() => setShowAddForm(false)} className="text-xs">
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAddKnowledge}
                    disabled={!newKnowledge.title || !newKnowledge.content}
                    className="bg-primary hover:bg-primary/90 text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Entry
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Knowledge Entries Grid */}
          {filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border border-border rounded-sm bg-card text-center">
              <FileText className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-bold text-foreground">
                {knowledgeEntries.length === 0 ? "No knowledge entries yet" : "No matching entries"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                {knowledgeEntries.length === 0
                  ? `Add information so ${chatbot?.name || "your chatbot"} can answer customer questions automatically.`
                  : "Try clearing your search query or category filter."}
              </p>
              <Button onClick={() => setShowAddForm(true)} className="bg-primary text-xs font-bold">
                <Plus className="h-4 w-4 mr-1.5" /> Add First Entry
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => {
                const isEditing = editingKnowledge?.id === entry.id;

                if (isEditing) {
                  return (
                    <div key={entry.id} className="p-5 rounded-sm border border-primary bg-card shadow-md space-y-3">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-1.5">
                        <Edit3 className="h-4 w-4" /> Edit Knowledge Entry
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div>
                          <Label className="font-bold mb-1 block">Title</Label>
                          <Input
                            value={editingKnowledge.title}
                            onChange={(e) => setEditingKnowledge({ ...editingKnowledge, title: e.target.value })}
                            className="text-xs"
                          />
                        </div>
                        <div>
                          <Label className="font-bold mb-1 block">Category</Label>
                          <Input
                            value={editingKnowledge.category || ""}
                            onChange={(e) => setEditingKnowledge({ ...editingKnowledge, category: e.target.value })}
                            className="text-xs"
                          />
                        </div>
                        <div>
                          <Label className="font-bold mb-1 block">Content</Label>
                          <Textarea
                            rows={5}
                            value={editingKnowledge.content}
                            onChange={(e) => setEditingKnowledge({ ...editingKnowledge, content: e.target.value })}
                            className="text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteKnowledge(entry.id)}
                          className="h-8 text-rose-500 hover:bg-rose-500/10 text-xs font-bold"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                        </Button>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={handleCancelEdit} className="h-8 text-xs font-semibold">
                            Cancel
                          </Button>
                          <Button size="sm" onClick={handleUpdateKnowledge} className="h-8 bg-primary text-xs font-bold">
                            <Save className="h-3.5 w-3.5 mr-1" /> Save
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={entry.id}
                    onClick={() => handleEditKnowledge(entry)}
                    className="group cursor-pointer rounded-sm border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <h4 className="font-bold text-base text-foreground group-hover:text-primary transition-colors truncate">
                            {entry.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {entry.category && (
                            <Badge variant="outline" className="text-[10px] font-bold bg-primary/10 text-primary border-primary/20">
                              {entry.category}
                            </Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteKnowledge(entry.id);
                            }}
                            className="h-7 w-7 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="bg-muted/30 p-3 rounded-lg border border-border/60 mb-4 text-xs text-foreground/80 leading-relaxed font-mono">
                        <p className="line-clamp-3">
                          {entry.content}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs text-muted-foreground">
                      <span className="font-semibold">{entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0} words trained</span>
                      <span className="font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        Click to edit →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pro Tips Banner */}
          <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-foreground space-y-1">
              <span className="font-bold text-blue-900 dark:text-blue-400 block">Pro Tips for Training AI Chatbots</span>
              <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                <li>Write clear, structured Q&A pairs (e.g. Q: What is your refund policy? A: We offer 30 days money-back).</li>
                <li>Group related knowledge entries using identical Category tags for easy filtering.</li>
                <li>Keep information specific, accurate, and up to date for maximum AI answer confidence.</li>
              </ul>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
