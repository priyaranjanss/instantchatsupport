"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

import { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Save,
  ArrowLeft,
  FileText,
  Plus,
  Search,
  Bot,
  Brain,
  Trash2,
  Edit3,
  BookOpen,
  Settings,
  Upload,
  FileSpreadsheet,
  Image as ImageIcon,
  Globe,
  RefreshCw,
  Layers,
  Table as TableIcon,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  ShieldCheck,
  SearchCode,
  Loader2,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

type ContentTypeFilter = "all" | "pdf" | "csv" | "image" | "text" | "web";
type ViewMode = "grouped" | "grid" | "table";
type PreviewChunk = { index: number; heading: string | null; content: string; tokens: number };

export default function ChatbotKnowledgePage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([]);
  const { guardAction } = useRequireSubscription();

  // Filters & Layout State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<ContentTypeFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grouped");
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [addSourceMode, setAddSourceMode] = useState<"file" | "text" | "image" | "web">("file");
  const [editingKnowledge, setEditingKnowledge] = useState<any>(null);

  // Add Entry Form States
  const [entryTitle, setEntryTitle] = useState("");
  const [entryCategory, setEntryCategory] = useState("");
  const [entryContent, setEntryContent] = useState("");
  const [entrySourceUrl, setEntrySourceUrl] = useState("");
  const [entrySourceType, setEntrySourceType] = useState<ContentTypeFilter>("text");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [parsedStats, setParsedStats] = useState<{ words: number; tokens: number } | null>(null);
  const [pdfWarning, setPdfWarning] = useState<string | null>(null);
  const [previewChunks, setPreviewChunks] = useState<PreviewChunk[]>([]);
  const [previewTab, setPreviewTab] = useState<"text" | "chunks">("text");
  const [viewingDoc, setViewingDoc] = useState<any>(null);
  const [viewDocTab, setViewDocTab] = useState<"text" | "chunks">("text");
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Web Scraper State
  const [webUrlInput, setWebUrlInput] = useState("");
  const [isScrapingWeb, setIsScrapingWeb] = useState(false);

  // Input Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // AI Search Tester Drawer
  const [showTestSearch, setShowTestSearch] = useState(false);
  const [testQuery, setTestQuery] = useState("");
  const [testSearchType, setTestSearchType] = useState<"semantic" | "hybrid" | "keyword">("semantic");
  const [testResults, setTestResults] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Re-index State
  const [showReindexModal, setShowReindexModal] = useState(false);
  const [isReindexing, setIsReindexing] = useState(false);
  const [reindexStatus, setReindexStatus] = useState<any>(null);

  useEffect(() => {
    fetchChatbot();
    fetchKnowledge();
  }, [chatbotId]);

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

  const getEntrySourceType = (entry: any): ContentTypeFilter => {
    const metaType = entry.metadata?.sourceType;
    if (metaType) return metaType;
    const titleLower = (entry.title || "").toLowerCase();
    const contentLower = (entry.content || "").toLowerCase();

    if (titleLower.endsWith(".pdf") || contentLower.includes("[pdf]")) return "pdf";
    if (titleLower.endsWith(".csv") || titleLower.endsWith(".tsv") || contentLower.includes("[dataset:")) return "csv";
    if (titleLower.endsWith(".png") || titleLower.endsWith(".jpg") || titleLower.endsWith(".jpeg") || contentLower.includes("[image ocr")) return "image";
    if (entry.sourceUrl || titleLower.startsWith("http") || contentLower.includes("source url:")) return "web";
    return "text";
  };

  // Grouped Documents computation (Prevents duplicate content display)
  const groupedDocuments = useMemo(() => {
    const docMap: Record<string, {
      docId: string;
      title: string;
      sourceType: ContentTypeFilter;
      fileName?: string;
      sourceUrl?: string;
      category?: string;
      chunks: any[];
      totalWords: number;
      totalTokens: number;
      createdAt: string;
      isActive: boolean;
    }> = {};

    knowledgeEntries.forEach((entry) => {
      const sourceType = getEntrySourceType(entry);
      let docId = entry.metadata?.docId;

      if (!docId) {
        const baseTitle = entry.title.replace(/\s*\(Part\s*\d+\/\d+\)/i, "").trim();
        docId = `doc_${baseTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
      }

      const words = entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0;
      const tokens = entry.metadata?.chunk_tokens || Math.round(words * 1.3);

      if (!docMap[docId]) {
        const baseTitle = entry.title.replace(/\s*\(Part\s*\d+\/\d+\)/i, "").trim();
        docMap[docId] = {
          docId,
          title: baseTitle,
          sourceType,
          fileName: entry.metadata?.fileName || entry.metadata?.filename,
          sourceUrl: entry.sourceUrl,
          category: entry.category,
          chunks: [entry],
          totalWords: words,
          totalTokens: tokens,
          createdAt: entry.createdAt,
          isActive: entry.isActive ?? true,
        };
      } else {
        docMap[docId].chunks.push(entry);
        docMap[docId].totalWords += words;
        docMap[docId].totalTokens += tokens;
        if (!docMap[docId].category && entry.category) {
          docMap[docId].category = entry.category;
        }
      }
    });

    return Object.values(docMap).map((doc) => ({
      ...doc,
      chunks: [...doc.chunks].sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0)),
    }));
  }, [knowledgeEntries]);

  const categories = useMemo(() => {
    const cats = knowledgeEntries.map((entry) => entry.category).filter(Boolean);
    return ["all", ...Array.from(new Set(cats))];
  }, [knowledgeEntries]);

  const filteredEntries = useMemo(() => {
    return knowledgeEntries.filter((entry) => {
      const matchesSearch =
        entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (entry.category && entry.category.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = selectedCategory === "all" || entry.category === selectedCategory;
      const entryType = getEntrySourceType(entry);
      const matchesType = selectedType === "all" || entryType === selectedType;

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [knowledgeEntries, searchQuery, selectedCategory, selectedType]);

  const filteredGroupedDocs = useMemo(() => {
    return groupedDocuments.filter((doc) => {
      const matchesSearch =
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.category && doc.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
        doc.chunks.some((c) => c.content.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = selectedCategory === "all" || doc.category === selectedCategory;
      const matchesType = selectedType === "all" || doc.sourceType === selectedType;

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [groupedDocuments, searchQuery, selectedCategory, selectedType]);

  const stats = useMemo(() => {
    const totalEntries = knowledgeEntries.length;
    const totalDocs = groupedDocuments.length;
    const totalWords = knowledgeEntries.reduce(
      (sum, entry) => sum + (entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0),
      0
    );

    const typeCounts = {
      pdf: knowledgeEntries.filter((e) => getEntrySourceType(e) === "pdf").length,
      csv: knowledgeEntries.filter((e) => getEntrySourceType(e) === "csv").length,
      image: knowledgeEntries.filter((e) => getEntrySourceType(e) === "image").length,
      web: knowledgeEntries.filter((e) => getEntrySourceType(e) === "web").length,
      text: knowledgeEntries.filter((e) => getEntrySourceType(e) === "text").length,
    };

    const categoriesCount = new Set(knowledgeEntries.map((e) => e.category).filter(Boolean)).size;

    return { totalEntries, totalDocs, totalWords, typeCounts, categoriesCount };
  }, [knowledgeEntries, groupedDocuments]);

  const resetAddForm = () => {
    setEntryTitle("");
    setEntryCategory("");
    setEntryContent("");
    setEntrySourceUrl("");
    setUploadedFileName("");
    setParsedStats(null);
    setPdfWarning(null);
    setPreviewChunks([]);
    setPreviewTab("text");
    setWebUrlInput("");
    setShowAddModal(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, expectedType?: ContentTypeFilter) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingFile(true);
    setUploadedFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const token = localStorage.getItem("token");
      const res = await fetch("/api/parse-document", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to parse document");
      }

      setEntryContent(data.text);
      setPreviewChunks(Array.isArray(data.chunks) ? data.chunks : []);
      setPreviewTab("text");
      if (!entryTitle) {
        const cleanName = file.name.replace(/\.[^/.]+$/, "");
        setEntryTitle(cleanName);
      }

      setParsedStats({
        words: data.wordCount || data.text.split(/\s+/).filter(Boolean).length,
        tokens: data.tokenCount || Math.round(data.text.length / 4),
      });
      setPdfWarning(data.pdfWarning || null);

      if (expectedType) {
        setEntrySourceType(expectedType);
      } else if (file.name.endsWith(".pdf") || file.type === "application/pdf") {
        setEntrySourceType("pdf");
      } else if (file.name.endsWith(".csv") || file.name.endsWith(".tsv")) {
        setEntrySourceType("csv");
      } else if (file.type.startsWith("image/")) {
        setEntrySourceType("image");
      } else {
        setEntrySourceType("text");
      }
    } catch (error: any) {
      void alertDialog({ title: "Something went wrong", description: error.message || "Error parsing file", tone: "error" });
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleScrapeWebUrl = async () => {
    if (!webUrlInput || !webUrlInput.trim()) {
      void alertDialog({ title: "Check your input", description: "Please enter a valid website URL", tone: "error" });
      return;
    }

    setIsScrapingWeb(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/parse-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: webUrlInput }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to scrape web page");

      setEntryTitle(data.title || webUrlInput);
      setEntryContent(data.text);
      setEntrySourceUrl(data.sourceUrl || webUrlInput);
      setEntrySourceType("web");
      setPreviewChunks(Array.isArray(data.chunks) ? data.chunks : []);
      setPreviewTab("text");
      setParsedStats({
        words: data.wordCount,
        tokens: data.tokenCount,
      });
    } catch (error: any) {
      void alertDialog({ title: "Something went wrong", description: error.message || "Failed to extract web content", tone: "error" });
    } finally {
      setIsScrapingWeb(false);
    }
  };

  const handleAddKnowledgeSubmit = async () => {
    await guardAction(async () => {
      if (!entryTitle || !entryContent) {
        void alertDialog({ title: "Check your input", description: "Please fill in title and content", tone: "error" });
        return;
      }

      setIsSubmitting(true);
      try {
        const token = localStorage.getItem("token");
        const docId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: entryTitle,
            content: entryContent,
            category: entryCategory || "General",
            sourceUrl: entrySourceUrl || null,
            sourceType: entrySourceType,
            docId,
            metadata: {
              fileName: uploadedFileName || null,
              sourceType: entrySourceType,
              docId,
            },
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to save knowledge");
        }

        resetAddForm();
        fetchKnowledge();
      } catch (error: any) {
        console.error("Add knowledge error:", error);
        void alertDialog({ title: "Something went wrong", description: error.message || "Failed to add knowledge entry", tone: "error" });
      } finally {
        setIsSubmitting(false);
      }
    });
  };

  const handleUpdateKnowledge = async () => {
    if (!editingKnowledge?.title || !editingKnowledge?.content) {
      void alertDialog({ title: "Check your input", description: "Please fill in title and content", tone: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${editingKnowledge.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingKnowledge.title,
          content: editingKnowledge.content,
          category: editingKnowledge.category,
          isActive: editingKnowledge.isActive,
        }),
      });

      if (!res.ok) throw new Error("Update failed");

      setEditingKnowledge(null);
      fetchKnowledge();
    } catch (error) {
      console.error("Update error:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to update entry", tone: "error" });
    }
  };

  const handleDeleteKnowledge = async (entryId?: string, docId?: string) => {
    const targetText = docId ? "all chunks of this document" : "this knowledge entry";
    const confirmed = await confirmDialog({
      title: docId ? "Delete document?" : "Delete knowledge entry?",
      description: `This will permanently delete ${targetText} from the chatbot's knowledge base.`,
      confirmText: "Delete",
      tone: "destructive",
    });
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const queryParam = docId ? `docId=${docId}` : `entryId=${entryId}`;
      await fetch(`/api/chatbots/${chatbotId}/knowledge?${queryParam}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchKnowledge();
      setEditingKnowledge(null);
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handleRunTestSearch = async () => {
    if (!testQuery || !testQuery.trim()) return;

    setIsSearching(true);
    setTestResults(null);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge/test-search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: testQuery,
          searchType: testSearchType,
          topK: 5,
        }),
      });

      const data = await res.json();
      setTestResults(data);
    } catch (error) {
      console.error("Test search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleTriggerReindex = async (force: boolean = false) => {
    setIsReindexing(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge/reindex`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ force }),
      });

      const data = await res.json();
      setReindexStatus(data);
      fetchKnowledge();
    } catch (error) {
      console.error("Reindex error:", error);
    } finally {
      setIsReindexing(false);
    }
  };

  const handleInsertSampleFaq = () => {
    setEntryTitle("Refund & Return Policy");
    setEntryCategory("Policies");
    setEntryContent(
      `Q: What is your refund policy?\nA: We offer a 30-day money-back guarantee for all plans. Contact support within 30 days of purchase for a full refund.\n\nQ: How long does a refund take to process?\nA: Refunds process within 3-5 business days back to your original payment method.`
    );
    setEntrySourceType("text");
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <div className="flex items-center justify-center p-12 border border-border rounded-sm bg-card text-xs text-muted-foreground gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading Knowledge Base...</span>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Knowledge Base & AI Training"
        description="Manage FAQs, PDF documents, CSV datasets, image OCR text, and web pages for AI vector embedding."
      >
        <div className="space-y-4">
          {/* Header Card (Rounded-sm) */}
          <div className="p-4 rounded-sm border border-border bg-card shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="h-10 w-10 rounded-sm flex items-center justify-center text-white font-bold shrink-0"
                style={{ backgroundColor: chatbot?.primaryColor || "#173D4D" }}
              >
                <Bot className="h-5 w-5" />
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-bold text-foreground truncate">
                    {chatbot?.name || "Knowledge Base"}
                  </h2>
                  <Badge
                    variant="outline"
                    className="font-medium text-[10px] px-2 py-0.5 bg-muted text-muted-foreground border-border rounded-sm"
                  >
                    {chatbot?.isActive ? "Active Bot" : "Inactive"}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  Model: {chatbot?.aiModel || "GPT-3.5"} • {chatbot?.websiteUrl || "Global Base"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/chatbots/${chatbotId}`)}
                className="h-8 text-xs font-medium border-border rounded-sm"
              >
                <Settings className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                Settings
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReindexModal(true)}
                className="h-8 text-xs font-medium border-border rounded-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                Sync
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTestSearch(true)}
                className="h-8 text-xs font-medium border-border rounded-sm"
              >
                <SearchCode className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                Test Search
              </Button>

              <Button
                onClick={() => setShowAddModal(true)}
                className="h-8 px-3.5 bg-primary text-xs font-bold gap-1.5 rounded-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Content
              </Button>
            </div>
          </div>

          {/* Stats Bar (Rounded-sm) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-sm border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">Documents</div>
              <div className="text-xl font-extrabold text-foreground mt-0.5">
                {stats.totalDocs} <span className="text-xs font-normal text-muted-foreground">({stats.totalEntries} chunks)</span>
              </div>
            </div>

            <div className="rounded-sm border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">Total Words</div>
              <div className="text-xl font-extrabold text-foreground mt-0.5">
                {stats.totalWords.toLocaleString()}
              </div>
            </div>

            <div className="rounded-sm border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">Content Types</div>
              <div className="flex items-center gap-1.5 mt-1 text-xs font-medium text-muted-foreground flex-wrap">
                <span>{stats.typeCounts.pdf} PDF</span> •
                <span>{stats.typeCounts.csv} CSV</span> •
                <span>{stats.typeCounts.image} Image</span> •
                <span>{stats.typeCounts.web} Web</span> •
                <span>{stats.typeCounts.text} Text</span>
              </div>
            </div>

            <div className="rounded-sm border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">Embedding Vector</div>
              <div className="text-sm font-bold text-foreground flex items-center gap-1.5 mt-1">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> 1536-dim RAG Synced
              </div>
            </div>
          </div>

          {/* Search, Content Type Dropdown & View Toggle Toolbar (Rounded-sm) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-sm border border-border bg-card">
            <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search knowledge entries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-sm"
                />
              </div>

              {/* CONTENT TYPE DROPDOWN */}
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as ContentTypeFilter)}
                className="h-8 border border-border bg-background rounded-sm px-2.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                <option value="all">All Types ({stats.totalEntries})</option>
                <option value="pdf">PDF & Documents ({stats.typeCounts.pdf})</option>
                <option value="csv">CSV Datasets ({stats.typeCounts.csv})</option>
                <option value="image">Image OCR ({stats.typeCounts.image})</option>
                <option value="web">Web Pages ({stats.typeCounts.web})</option>
                <option value="text">Text & FAQs ({stats.typeCounts.text})</option>
              </select>

              {/* CATEGORY DROPDOWN */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-8 border border-border bg-background rounded-sm px-2.5 text-xs text-foreground focus:outline-none cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
            </div>

            {/* View Mode Toggle with Active Label Expansion (Rounded-sm) */}
            <div className="flex items-center gap-1 bg-muted p-1 rounded-sm border border-border shrink-0">
              <Button
                variant={viewMode === "grouped" ? "default" : "ghost"}
                size={viewMode === "grouped" ? "sm" : "icon"}
                onClick={() => setViewMode("grouped")}
                className={`h-7 transition-all duration-200 text-xs font-bold rounded-sm gap-1.5 ${
                  viewMode === "grouped"
                    ? "bg-primary text-white shadow-2xs px-2.5"
                    : "w-7 text-muted-foreground hover:text-foreground hover:bg-background/60"
                }`}
                title="Grouped Documents View (No Duplicate Clutter)"
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                {viewMode === "grouped" && <span>Grouped Docs</span>}
              </Button>

              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size={viewMode === "grid" ? "sm" : "icon"}
                onClick={() => setViewMode("grid")}
                className={`h-7 transition-all duration-200 text-xs font-bold rounded-sm gap-1.5 ${
                  viewMode === "grid"
                    ? "bg-primary text-white shadow-2xs px-2.5"
                    : "w-7 text-muted-foreground hover:text-foreground hover:bg-background/60"
                }`}
                title="Raw Vector Chunks Grid"
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                {viewMode === "grid" && <span>Raw Chunks</span>}
              </Button>

              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size={viewMode === "table" ? "sm" : "icon"}
                onClick={() => setViewMode("table")}
                className={`h-7 transition-all duration-200 text-xs font-bold rounded-sm gap-1.5 ${
                  viewMode === "table"
                    ? "bg-primary text-white shadow-2xs px-2.5"
                    : "w-7 text-muted-foreground hover:text-foreground hover:bg-background/60"
                }`}
                title="Master Table View"
              >
                <TableIcon className="h-3.5 w-3.5 shrink-0" />
                {viewMode === "table" && <span>Master Table</span>}
              </Button>
            </div>
          </div>

          {/* MAIN KNOWLEDGE CONTENT AREA */}
          {filteredGroupedDocs.length === 0 && viewMode === "grouped" ? (
            <div className="flex flex-col items-center justify-center p-10 border border-border rounded-sm bg-card text-center">
              <FileText className="h-10 w-10 text-muted-foreground/30 mb-2" />
              <h3 className="text-sm font-bold text-foreground">
                {knowledgeEntries.length === 0 ? "No knowledge base content yet" : "No matching entries"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-xs mt-1 mb-3">
                Upload files (PDF, CSV, Images), URLs, or FAQs to train your chatbot.
              </p>
              <Button onClick={() => setShowAddModal(true)} className="bg-primary text-xs font-bold h-8 gap-1.5 rounded-sm">
                <Plus className="h-3.5 w-3.5" /> Add Content
              </Button>
            </div>
          ) : viewMode === "grouped" ? (
            /* GROUPED DOCUMENTS VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredGroupedDocs.map((doc) => {
                const isExpanded = expandedDocs[doc.docId] ?? false;

                const getIcon = (type: ContentTypeFilter) => {
                  switch (type) {
                    case "pdf":
                      return FileText;
                    case "csv":
                      return FileSpreadsheet;
                    case "image":
                      return ImageIcon;
                    case "web":
                      return Globe;
                    default:
                      return BookOpen;
                  }
                };

                const IconComp = getIcon(doc.sourceType);

                return (
                  <div
                    key={doc.docId}
                    className="rounded-sm border border-border bg-card p-4 flex flex-col justify-between space-y-3 hover:border-border/80 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 rounded-sm bg-muted text-muted-foreground shrink-0">
                            <IconComp className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{doc.title}</h4>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              {doc.sourceType.toUpperCase()} • {doc.totalWords.toLocaleString()} words
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {doc.category && (
                            <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground rounded-sm">
                              {doc.category}
                            </Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteKnowledge(undefined, doc.docId)}
                            className="h-7 w-7 text-muted-foreground hover:text-rose-500 rounded-sm"
                            title="Delete Document"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="bg-muted/30 p-2.5 rounded-sm border border-border/60 text-xs text-foreground/80 leading-relaxed font-mono">
                        <pre className="whitespace-pre-wrap break-words max-h-28 overflow-hidden">
                          {doc.chunks.map((chunk: any) => chunk.content).join("\n\n")}
                        </pre>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setViewDocTab("text");
                            setViewingDoc(doc);
                          }}
                          className="h-7 text-[11px] font-medium rounded-sm"
                        >
                          View full text
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setViewDocTab("chunks");
                            setViewingDoc(doc);
                            setExpandedDocs((prev) => ({ ...prev, [doc.docId]: true }));
                          }}
                          className="h-7 text-[11px] font-medium text-muted-foreground hover:text-foreground rounded-sm"
                        >
                          View {doc.chunks.length} chunks
                        </Button>
                      </div>

                      {doc.chunks.length > 1 && (
                        <div className="mt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setExpandedDocs((prev) => ({ ...prev, [doc.docId]: !prev[doc.docId] }))
                            }
                            className="h-6 text-[11px] font-medium text-muted-foreground hover:text-foreground gap-1 p-0 rounded-sm"
                          >
                            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            {isExpanded ? "Hide" : "Show"} chunks on this card
                          </Button>

                          {isExpanded && (
                            <div className="mt-2 space-y-2 border-t border-border/60 pt-2">
                              {doc.chunks.map((chunk: any, idx: number) => (
                                <div
                                  key={chunk.id}
                                  className="p-2 rounded-sm border border-border/60 bg-background/50 text-xs"
                                >
                                  <div className="flex items-start justify-between gap-2 mb-1">
                                    <span className="font-medium text-foreground text-[11px]">
                                      Chunk {idx + 1}/{doc.chunks.length}
                                      {chunk.metadata?.heading ? ` · ${chunk.metadata.heading}` : ""}
                                    </span>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setEditingKnowledge(chunk)}
                                        className="h-6 w-6 text-muted-foreground hover:text-foreground rounded-sm"
                                      >
                                        <Edit3 className="h-3 w-3" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDeleteKnowledge(chunk.id)}
                                        className="h-6 w-6 text-muted-foreground hover:text-rose-500 rounded-sm"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                  <pre className="whitespace-pre-wrap break-words text-[11px] font-mono text-muted-foreground">
                                    {chunk.content}
                                  </pre>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                      <span>{doc.chunks.length} Chunk(s)</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingKnowledge(doc.chunks[0])}
                        className="h-6 text-[11px] font-medium text-foreground hover:bg-muted rounded-sm"
                      >
                        <Edit3 className="h-3 w-3 mr-1" /> Edit
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === "grid" ? (
            /* ALL RAW CHUNKS GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredEntries.map((entry) => {
                const sourceType = getEntrySourceType(entry);
                return (
                  <div
                    key={entry.id}
                    className="rounded-sm border border-border bg-card p-3.5 flex flex-col justify-between space-y-2 hover:border-border/80 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="min-w-0">
                          <h4 className="font-bold text-xs text-foreground truncate">{entry.title}</h4>
                          <span className="text-[10px] text-muted-foreground uppercase font-medium">
                            {sourceType} • {entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0} words
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingKnowledge(entry)}
                            className="h-6 w-6 text-muted-foreground hover:text-foreground rounded-sm"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteKnowledge(entry.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-rose-500 rounded-sm"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      <div className="bg-muted/30 p-2 rounded-sm border border-border/60 text-xs text-muted-foreground font-mono leading-relaxed">
                        <pre className="whitespace-pre-wrap break-words max-h-40 overflow-y-auto">{entry.content}</pre>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[10px] text-muted-foreground">
                      <span>{entry.category || "General"}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">Vector Ready</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* TABLE VIEW */
            <div className="rounded-sm border border-border bg-card overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold text-[11px]">
                  <tr>
                    <th className="p-2.5">Title</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Words</th>
                    <th className="p-2.5">Vector</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredEntries.map((entry) => {
                    const sourceType = getEntrySourceType(entry);
                    const words = entry.content ? entry.content.split(/\s+/).filter(Boolean).length : 0;
                    return (
                      <tr key={entry.id} className="hover:bg-muted/20">
                        <td className="p-2.5 max-w-xs">
                          <div className="font-bold text-foreground truncate">{entry.title}</div>
                        </td>
                        <td className="p-2.5 uppercase text-[10px] font-medium text-muted-foreground">{sourceType}</td>
                        <td className="p-2.5 text-muted-foreground">{entry.category || "General"}</td>
                        <td className="p-2.5 font-mono">{words}</td>
                        <td className="p-2.5 text-emerald-600 dark:text-emerald-400 font-medium">Synced</td>
                        <td className="p-2.5 text-right space-x-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingKnowledge(entry)}
                            className="h-6 w-6 text-muted-foreground hover:text-foreground rounded-sm"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteKnowledge(entry.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-rose-500 rounded-sm"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ADD KNOWLEDGE MODAL DIALOG (Rounded-sm) */}
          <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-5 rounded-sm">
              <DialogHeader>
                <DialogTitle className="text-base font-bold">
                  Add Knowledge Content
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Train {chatbot?.name || "your chatbot"} with files, FAQs, image OCR text, or URLs.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                {/* CONTENT SOURCE MODE DROPDOWN */}
                <div>
                  <Label className="text-xs font-semibold mb-1 block">Entry Source Format</Label>
                  <select
                    value={addSourceMode}
                    onChange={(e) => setAddSourceMode(e.target.value as any)}
                    className="w-full h-8 border border-border bg-background rounded-sm px-2.5 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
                  >
                    <option value="file">Upload Document File (PDF, DOCX, CSV, TSV, TXT, MD, JSON)</option>
                    <option value="text">Manual Text / FAQ Pair Entry</option>
                    <option value="image">Image Vision OCR (PNG, JPG, WEBP)</option>
                    <option value="web">Scrape Web Page URL</option>
                  </select>
                </div>

                {/* DYNAMIC CONTENT AREA BASED ON DROPDOWN SELECTION */}
                {addSourceMode === "file" && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border border-dashed border-border hover:border-primary/60 bg-muted/20 p-6 rounded-sm text-center cursor-pointer flex flex-col items-center justify-center space-y-1"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.csv,.tsv,.txt,.md,.json"
                      onChange={(e) => handleFileUpload(e)}
                      className="hidden"
                    />
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="font-medium text-xs text-foreground">Click to upload file</span>
                    <span className="text-[11px] text-muted-foreground">PDF, DOCX, CSV, TSV, TXT, MD, JSON (Max 10MB)</span>
                  </div>
                )}

                {addSourceMode === "image" && (
                  <div
                    onClick={() => imageInputRef.current?.click()}
                    className="border border-dashed border-border hover:border-primary/60 bg-muted/20 p-6 rounded-sm text-center cursor-pointer flex flex-col items-center justify-center space-y-1"
                  >
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "image")}
                      className="hidden"
                    />
                    <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    <span className="font-medium text-xs text-foreground">Click to upload image</span>
                    <span className="text-[11px] text-muted-foreground">PNG, JPG, WEBP (Vision OCR text extraction)</span>
                  </div>
                )}

                {addSourceMode === "web" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Website URL</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="https://example.com/page"
                        value={webUrlInput}
                        onChange={(e) => setWebUrlInput(e.target.value)}
                        className="text-xs h-8 rounded-sm"
                      />
                      <Button
                        onClick={handleScrapeWebUrl}
                        disabled={isScrapingWeb || !webUrlInput}
                        className="h-8 text-xs font-bold shrink-0 rounded-sm"
                      >
                        {isScrapingWeb ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                            Scraping...
                          </>
                        ) : (
                          "Scrape"
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {addSourceMode === "text" && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Enter Q&A pairs or descriptive text</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleInsertSampleFaq}
                      className="h-6 text-[11px] font-medium rounded-sm"
                    >
                      Insert Sample FAQ
                    </Button>
                  </div>
                )}

                {isParsingFile && (
                  <div className="p-2.5 bg-muted rounded-sm text-xs text-foreground font-medium flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                    <span>Extracting document text...</span>
                  </div>
                )}

                {/* COMMON FORM FIELDS */}
                <div className="space-y-2.5 pt-2 border-t border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <Label className="text-xs font-medium mb-1 block">Title *</Label>
                      <Input
                        placeholder="e.g. Return Policy, Pricing Sheet"
                        value={entryTitle}
                        onChange={(e) => setEntryTitle(e.target.value)}
                        className="text-xs h-8 rounded-sm"
                      />
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-1 block">Category</Label>
                      <Input
                        placeholder="e.g. FAQ, Policies, Products"
                        value={entryCategory}
                        onChange={(e) => setEntryCategory(e.target.value)}
                        className="text-xs h-8 rounded-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1 gap-2">
                      <Label className="text-xs font-medium">Content *</Label>
                      {parsedStats && (
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {parsedStats.words} words • ~{parsedStats.tokens} tokens
                          {previewChunks.length > 0 ? ` • ${previewChunks.length} chunks` : ""}
                        </span>
                      )}
                      {pdfWarning && (
                        <span className="text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
                          ⚠ {pdfWarning}
                        </span>
                      )}
                    </div>
                    {previewChunks.length > 0 && (
                      <div className="flex gap-1 mb-2">
                        <Button
                          type="button"
                          variant={previewTab === "text" ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() => setPreviewTab("text")}
                          className="h-7 text-[11px] rounded-sm"
                        >
                          Full extracted text
                        </Button>
                        <Button
                          type="button"
                          variant={previewTab === "chunks" ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() => setPreviewTab("chunks")}
                          className="h-7 text-[11px] rounded-sm"
                        >
                          Chunks ({previewChunks.length})
                        </Button>
                      </div>
                    )}
                    {previewTab === "chunks" && previewChunks.length > 0 ? (
                      <div className="max-h-[420px] overflow-y-auto space-y-2 border border-border rounded-sm p-2 bg-muted/20">
                        {previewChunks.map((chunk) => (
                          <div key={chunk.index} className="rounded-sm border border-border bg-background p-2.5">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[11px] font-semibold text-foreground">
                                Chunk {chunk.index + 1}/{previewChunks.length}
                                {chunk.heading ? ` · ${chunk.heading}` : ""}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">{chunk.tokens} tokens</span>
                            </div>
                            <pre className="whitespace-pre-wrap break-words text-xs font-mono text-foreground leading-relaxed">
                              {chunk.content}
                            </pre>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <Textarea
                        rows={16}
                        placeholder="Extracted content text..."
                        value={entryContent}
                        onChange={(e) => {
                          setEntryContent(e.target.value);
                          const w = e.target.value.split(/\s+/).filter(Boolean).length;
                          setParsedStats({ words: w, tokens: Math.round(w * 1.3) });
                        }}
                        className="text-xs font-mono rounded-sm min-h-[280px]"
                      />
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={resetAddForm} className="text-xs h-8 rounded-sm">
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleAddKnowledgeSubmit}
                  disabled={isSubmitting || !entryTitle || !entryContent}
                  className="bg-primary text-xs font-bold h-8 gap-1 rounded-sm"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                      Saving...
                    </>
                  ) : (
                    "Save Entry"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* EDIT KNOWLEDGE MODAL DIALOG (Rounded-sm) */}
          {editingKnowledge && (
            <Dialog open={!!editingKnowledge} onOpenChange={() => setEditingKnowledge(null)}>
              <DialogContent className="max-w-lg p-5 rounded-sm">
                <DialogHeader>
                  <DialogTitle className="text-sm font-bold flex items-center gap-2">
                    <Edit3 className="h-4 w-4" /> Edit Knowledge Entry
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-2.5">
                  <div>
                    <Label className="text-xs font-medium mb-1 block">Title</Label>
                    <Input
                      value={editingKnowledge.title}
                      onChange={(e) => setEditingKnowledge({ ...editingKnowledge, title: e.target.value })}
                      className="text-xs h-8 rounded-sm"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1 block">Category</Label>
                    <Input
                      value={editingKnowledge.category || ""}
                      onChange={(e) => setEditingKnowledge({ ...editingKnowledge, category: e.target.value })}
                      className="text-xs h-8 rounded-sm"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1 block">Content</Label>
                    <Textarea
                      rows={16}
                      value={editingKnowledge.content}
                      onChange={(e) => setEditingKnowledge({ ...editingKnowledge, content: e.target.value })}
                      className="text-xs font-mono rounded-sm min-h-[240px]"
                    />
                  </div>
                </div>

                <DialogFooter className="pt-3 border-t border-border flex justify-between w-full">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteKnowledge(editingKnowledge.id)}
                    className="text-rose-500 hover:bg-rose-500/10 text-xs font-medium h-8 rounded-sm"
                  >
                    Delete
                  </Button>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditingKnowledge(null)} className="text-xs h-8 rounded-sm">
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleUpdateKnowledge} className="bg-primary text-xs font-bold h-8 rounded-sm">
                      Save
                    </Button>
                  </div>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {viewingDoc && (
            <Dialog open={!!viewingDoc} onOpenChange={() => setViewingDoc(null)}>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden p-5 rounded-sm flex flex-col">
                <DialogHeader>
                  <DialogTitle className="text-sm font-bold">{viewingDoc.title}</DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    {viewingDoc.chunks.length} chunks • {viewingDoc.totalWords.toLocaleString()} words
                  </DialogDescription>
                </DialogHeader>
                <div className="flex gap-1 mb-2">
                  <Button
                    type="button"
                    variant={viewDocTab === "text" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewDocTab("text")}
                    className="h-7 text-[11px] rounded-sm"
                  >
                    Full extracted text
                  </Button>
                  <Button
                    type="button"
                    variant={viewDocTab === "chunks" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewDocTab("chunks")}
                    className="h-7 text-[11px] rounded-sm"
                  >
                    Chunks ({viewingDoc.chunks.length})
                  </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto max-h-[65vh] border border-border rounded-sm p-3 bg-muted/20">
                  {viewDocTab === "text" ? (
                    <pre className="whitespace-pre-wrap break-words text-xs font-mono text-foreground leading-relaxed">
                      {viewingDoc.chunks.map((chunk: any) => chunk.content).join("\n\n")}
                    </pre>
                  ) : (
                    <div className="space-y-3">
                      {viewingDoc.chunks.map((chunk: any, idx: number) => (
                        <div key={chunk.id || idx} className="rounded-sm border border-border bg-background p-3">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[11px] font-semibold">
                              Chunk {idx + 1}/{viewingDoc.chunks.length}
                              {chunk.metadata?.heading ? ` · ${chunk.metadata.heading}` : ""}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setViewingDoc(null);
                                setEditingKnowledge(chunk);
                              }}
                              className="h-6 text-[11px] rounded-sm"
                            >
                              Edit
                            </Button>
                          </div>
                          <pre className="whitespace-pre-wrap break-words text-xs font-mono text-foreground leading-relaxed">
                            {chunk.content}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}

          {/* AI SEARCH TESTER MODAL (Rounded-sm) */}
          <Dialog open={showTestSearch} onOpenChange={setShowTestSearch}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto p-5 rounded-sm">
              <DialogHeader>
                <DialogTitle className="text-sm font-bold flex items-center gap-2">
                  <SearchCode className="h-4 w-4" /> Test AI Vector Search
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Test semantic retrieval for customer questions.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a query (e.g. refund policy)..."
                    value={testQuery}
                    onChange={(e) => setTestQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleRunTestSearch()}
                    className="text-xs h-8 rounded-sm"
                  />
                  <Button
                    onClick={handleRunTestSearch}
                    disabled={isSearching || !testQuery}
                    className="text-xs font-bold h-8 shrink-0 rounded-sm"
                  >
                    {isSearching ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                        Searching...
                      </>
                    ) : (
                      "Search"
                    )}
                  </Button>
                </div>

                {testResults && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <div className="text-xs font-medium text-muted-foreground">
                      Results: {testResults.results?.length || 0} match(es)
                    </div>

                    <div className="space-y-2">
                      {testResults.results?.map((r: any, idx: number) => (
                        <div key={r.id || idx} className="p-2.5 rounded-sm border border-border bg-card text-xs space-y-1">
                          <div className="flex items-center justify-between font-bold text-foreground">
                            <span>{r.title}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{r.similarityPercentage}% Match</span>
                          </div>
                          <pre className="text-muted-foreground font-mono text-[11px] whitespace-pre-wrap break-words">
                            {r.content}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {/* RE-INDEX MODAL (Rounded-sm) */}
          <Dialog open={showReindexModal} onOpenChange={setShowReindexModal}>
            <DialogContent className="max-w-md p-5 rounded-sm">
              <DialogHeader>
                <DialogTitle className="text-sm font-bold flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" /> Re-index Vector Embeddings
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-2 text-xs text-muted-foreground">
                <p>Generates vector embeddings for entries missing vectors.</p>
                {reindexStatus && (
                  <div className="p-2 bg-muted rounded-sm text-foreground font-mono">
                    Re-indexed: {reindexStatus.reindexed} entries
                  </div>
                )}
              </div>

              <DialogFooter className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowReindexModal(false)} className="text-xs h-8 rounded-sm">
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleTriggerReindex(true)}
                  disabled={isReindexing}
                  className="bg-primary text-xs font-bold h-8 rounded-sm"
                >
                  {isReindexing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                      Indexing...
                    </>
                  ) : (
                    "Re-index All"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
