"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { FileSpreadsheet, FileText, FolderTree, Globe, Image as ImageIcon, Layers, Loader2, Type } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  EmptyState,
  Field,
  Panel,
  SearchField,
  Segmented,
  StatStrip,
  Toolbar,
  formatDate,
  formatNumber,
} from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";
import { useRequireSubscription } from "@/components/subscription-context";

type ContentTypeFilter = "all" | "pdf" | "csv" | "image" | "text" | "web";
type ViewMode = "grouped" | "grid" | "table";

/** Vercel rejects request bodies over 4.5 MB before the route runs; stay a little under it. */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
type PreviewChunk = { index: number; heading: string | null; content: string; tokens: number };

export default function ChatbotKnowledgePage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.chatbotId as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([]);
  const knowledgeRequest = useRef(0);
  const addInFlight = useRef(false);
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
      const res = await fetch(`/api/chatbots/${chatbotId}`);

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
    const requestId = ++knowledgeRequest.current;
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, { cache: "no-store" });
      const data = await res.json();
      if (requestId !== knowledgeRequest.current) return;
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

    // The server accepts request bodies up to 4.5 MB; a bigger file is refused by the platform
    // with a plain-text page, so say it clearly before uploading.
    if (file.size > MAX_UPLOAD_BYTES) {
      e.target.value = "";
      void alertDialog({
        title: "File is too large",
        description: `${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB. Upload a file under 4 MB, or split it into smaller files.`,
        tone: "error",
      });
      return;
    }

    setIsParsingFile(true);
    setUploadedFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-document", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({ error: res.status === 413 ? "This file is too large. Upload a file under 4 MB." : "Failed to parse document" }));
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
      const res = await fetch("/api/parse-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
    // A double click or Enter+click must not index the same source twice.
    if (addInFlight.current) return;
    addInFlight.current = true;
    try {
    await guardAction(async () => {
      if (!entryTitle || !entryContent) {
        void alertDialog({ title: "Check your input", description: "Please fill in title and content", tone: "error" });
        return;
      }

      setIsSubmitting(true);
      try {
        const docId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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

        const saved = await res.json().catch(() => null);
        const created = Array.isArray(saved?.entries) ? saved.entries : saved?.id ? [saved] : [];
        if (created.length) {
          setKnowledgeEntries((prev) => {
            const ids = new Set(created.map((entry: { id: string }) => entry.id));
            return [...created, ...prev.filter((entry) => !ids.has(entry.id))];
          });
        }

        resetAddForm();
        await fetchKnowledge();
      } catch (error: any) {
        console.error("Add knowledge error:", error);
        void alertDialog({ title: "Something went wrong", description: error.message || "Failed to add knowledge entry", tone: "error" });
      } finally {
        setIsSubmitting(false);
      }
    });
    } finally {
      addInFlight.current = false;
    }
  };

  const handleUpdateKnowledge = async () => {
    if (!editingKnowledge?.title || !editingKnowledge?.content) {
      void alertDialog({ title: "Check your input", description: "Please fill in title and content", tone: "error" });
      return;
    }

    try {
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge?entryId=${editingKnowledge.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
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
      const queryParam = docId ? `docId=${docId}` : `entryId=${entryId}`;
      await fetch(`/api/chatbots/${chatbotId}/knowledge?${queryParam}`, {
        method: "DELETE",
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
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge/test-search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge/reindex`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout title="Knowledge base" backHref="/dashboard/training">
          <LoadingSpinner label="Loading knowledge…" />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  const typeLabel: Record<string, string> = { pdf: "PDF", csv: "Spreadsheet", image: "Image", web: "Web page", text: "Text" };
  const typeIcon: Record<string, typeof FileText> = { pdf: FileText, csv: FileSpreadsheet, image: ImageIcon, web: Globe, text: Type };
  const TypeTile = ({ type }: { type: string }) => {
    const Icon = typeIcon[type] ?? Type;
    return (
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
    );
  };
  const wordCount = (text?: string) => (text ? text.split(/\s+/).filter(Boolean).length : 0);
  const chunkPre = "max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-muted/50 p-3 font-mono text-xs leading-5";

  return (
    <PremiumProtection>
      <DashboardLayout
        title={chatbot?.name ? `${chatbot.name} knowledge` : "Knowledge base"}
        backHref="/dashboard/training"
        description="Everything this chatbot can draw on when it answers."
        actions={
          <>
            <Button variant="outline" onClick={() => setShowTestSearch(true)}>
              Test search
            </Button>
            <Button variant="outline" onClick={() => setShowReindexModal(true)}>
              Re-index
            </Button>
            <Button onClick={() => setShowAddModal(true)}>Add content</Button>
          </>
        }
      >
        <StatStrip
          items={[
            { label: "Sources", value: formatNumber(stats.totalDocs), icon: FileText },
            { label: "Chunks", value: formatNumber(stats.totalEntries), icon: Layers },
            { label: "Words", value: formatNumber(stats.totalWords), icon: Type },
            { label: "Categories", value: formatNumber(stats.categoriesCount), icon: FolderTree },
          ]}
        />

        <Toolbar>
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search content" />
            <select
              aria-label="Type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as ContentTypeFilter)}
              className="native-select w-auto min-w-[130px]"
            >
              <option value="all">All types</option>
              <option value="pdf">PDF ({stats.typeCounts.pdf})</option>
              <option value="csv">Spreadsheet ({stats.typeCounts.csv})</option>
              <option value="image">Image ({stats.typeCounts.image})</option>
              <option value="web">Web page ({stats.typeCounts.web})</option>
              <option value="text">Text ({stats.typeCounts.text})</option>
            </select>
            <select
              aria-label="Category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="native-select w-auto min-w-[140px]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <Segmented
              label="View"
              value={viewMode === "grouped" ? "grouped" : "table"}
              onChange={(value) => setViewMode(value)}
              options={[
                { value: "grouped", label: "Sources" },
                { value: "table", label: "Chunks" },
              ]}
            />
        </Toolbar>

        <Panel flush>
          {viewMode === "grouped" ? (
            filteredGroupedDocs.length === 0 ? (
              <EmptyState
                title={knowledgeEntries.length === 0 ? "No knowledge yet" : "Nothing matches"}
                description={
                  knowledgeEntries.length === 0
                    ? "Upload documents, paste FAQs or import a web page so the chatbot can answer from them."
                    : "Try a different search, type or category."
                }
                action={knowledgeEntries.length === 0 ? <Button onClick={() => setShowAddModal(true)}>Add content</Button> : undefined}
              />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Source</TH>
                    <TH>Type</TH>
                    <TH>Category</TH>
                    <TH className="text-right">Chunks</TH>
                    <TH className="text-right">Words</TH>
                    <TH className="text-right">
                      <span className="sr-only">Actions</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {filteredGroupedDocs.map((doc) => (
                    <TR key={doc.docId}>
                      <TD className="max-w-[380px]">
                        <div className="flex items-center gap-3">
                          <TypeTile type={doc.sourceType} />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                setViewDocTab("text");
                                setViewingDoc(doc);
                              }}
                              className="block max-w-full truncate text-left font-medium hover:text-blue-700"
                            >
                              {doc.title}
                            </button>
                            <p className="truncate text-xs text-muted-foreground">
                              {doc.sourceUrl || doc.fileName || `Added ${formatDate(doc.createdAt)}`}
                            </p>
                          </div>
                        </div>
                      </TD>
                      <TD className="text-muted-foreground">{typeLabel[doc.sourceType] ?? doc.sourceType}</TD>
                      <TD className="text-muted-foreground">{doc.category || "—"}</TD>
                      <TD className="text-right tabular-nums">{doc.chunks.length}</TD>
                      <TD className="text-right tabular-nums">{formatNumber(doc.totalWords)}</TD>
                      <TD>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setViewDocTab("chunks");
                              setViewingDoc(doc);
                            }}
                          >
                            View
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setEditingKnowledge(doc.chunks[0])}>
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDeleteKnowledge(undefined, doc.docId)}
                          >
                            Delete
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )
          ) : filteredEntries.length === 0 ? (
            <EmptyState title="No chunks match" description="Try a different search, type or category." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Chunk</TH>
                  <TH>Type</TH>
                  <TH>Category</TH>
                  <TH className="text-right">Words</TH>
                  <TH className="text-right">
                    <span className="sr-only">Actions</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {filteredEntries.map((entry) => (
                  <TR key={entry.id}>
                    <TD className="max-w-[420px]">
                      <p className="truncate font-medium">{entry.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{entry.content}</p>
                    </TD>
                    <TD className="text-muted-foreground">{typeLabel[getEntrySourceType(entry)] ?? "Text"}</TD>
                    <TD className="text-muted-foreground">{entry.category || "—"}</TD>
                    <TD className="text-right tabular-nums">{formatNumber(wordCount(entry.content))}</TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingKnowledge(entry)}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteKnowledge(entry.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>

        {/* Add content */}
        <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add content</DialogTitle>
              <DialogDescription>
                Teach {chatbot?.name || "your chatbot"} from a file, an image, a web page or text you paste.
              </DialogDescription>
            </DialogHeader>

            <Tabs value={addSourceMode} onValueChange={(value) => setAddSourceMode(value as typeof addSourceMode)}>
              <TabsList>
                <TabsTrigger value="file">File</TabsTrigger>
                <TabsTrigger value="web">Web page</TabsTrigger>
                <TabsTrigger value="text">Text / FAQ</TabsTrigger>
                <TabsTrigger value="image">Image</TabsTrigger>
              </TabsList>
            </Tabs>

            {addSourceMode === "file" && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center rounded-md border border-dashed border-input px-4 py-8 text-center hover:bg-muted/40"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.csv,.tsv,.txt,.md,.json"
                  onChange={(e) => handleFileUpload(e)}
                  className="hidden"
                />
                <span className="text-sm font-medium">{uploadedFileName || "Choose a file"}</span>
                <span className="mt-1 text-xs text-muted-foreground">PDF, DOCX, CSV, TSV, TXT, MD or JSON · up to 10 MB</span>
              </button>
            )}

            {addSourceMode === "image" && (
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex w-full flex-col items-center rounded-md border border-dashed border-input px-4 py-8 text-center hover:bg-muted/40"
              >
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, "image")}
                  className="hidden"
                />
                <span className="text-sm font-medium">{uploadedFileName || "Choose an image"}</span>
                <span className="mt-1 text-xs text-muted-foreground">PNG, JPG or WEBP · text is extracted automatically</span>
              </button>
            )}

            {addSourceMode === "web" && (
              <Field label="Page URL" htmlFor="kb-url">
                <div className="flex gap-2">
                  <Input
                    id="kb-url"
                    placeholder="https://example.com/help/returns"
                    value={webUrlInput}
                    onChange={(e) => setWebUrlInput(e.target.value)}
                  />
                  <Button variant="outline" onClick={handleScrapeWebUrl} disabled={isScrapingWeb || !webUrlInput}>
                    {isScrapingWeb ? "Importing…" : "Import"}
                  </Button>
                </div>
              </Field>
            )}

            {addSourceMode === "text" && (
              <p className="rounded-md bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                Paste questions and answers, or any text.
              </p>
            )}

            {isParsingFile && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Extracting text…
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" htmlFor="kb-title">
                <Input
                  id="kb-title"
                  placeholder="Return policy"
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                />
              </Field>
              <Field label="Category" htmlFor="kb-category" hint="Optional">
                <Input
                  id="kb-category"
                  placeholder="Policies"
                  value={entryCategory}
                  onChange={(e) => setEntryCategory(e.target.value)}
                />
              </Field>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="kb-content">Content</Label>
                {parsedStats ? (
                  <span className="text-xs text-muted-foreground">
                    {formatNumber(parsedStats.words)} words · ~{formatNumber(parsedStats.tokens)} tokens
                    {previewChunks.length > 0 ? ` · ${previewChunks.length} chunks` : ""}
                  </span>
                ) : null}
              </div>
              {pdfWarning ? <p className="text-xs text-amber-700">{pdfWarning}</p> : null}
              {previewChunks.length > 0 ? (
                <Segmented
                  label="Preview"
                  value={previewTab}
                  onChange={setPreviewTab}
                  options={[
                    { value: "text", label: "Text" },
                    { value: "chunks", label: "Chunks", count: previewChunks.length },
                  ]}
                />
              ) : null}
              {previewTab === "chunks" && previewChunks.length > 0 ? (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {previewChunks.map((chunk) => (
                    <div key={chunk.index} className="rounded-md border border-border p-3">
                      <p className="mb-2 flex justify-between text-xs text-muted-foreground">
                        <span>
                          Chunk {chunk.index + 1} of {previewChunks.length}
                          {chunk.heading ? ` · ${chunk.heading}` : ""}
                        </span>
                        <span>{chunk.tokens} tokens</span>
                      </p>
                      <pre className={chunkPre}>{chunk.content}</pre>
                    </div>
                  ))}
                </div>
              ) : (
                <Textarea
                  id="kb-content"
                  rows={12}
                  placeholder="Extracted or pasted text"
                  value={entryContent}
                  onChange={(e) => {
                    setEntryContent(e.target.value);
                    const w = e.target.value.split(/\s+/).filter(Boolean).length;
                    setParsedStats({ words: w, tokens: Math.round(w * 1.3) });
                  }}
                />
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={resetAddForm}>
                Cancel
              </Button>
              <Button onClick={handleAddKnowledgeSubmit} disabled={isSubmitting || !entryTitle || !entryContent}>
                {isSubmitting ? "Saving…" : "Save content"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit chunk */}
        {editingKnowledge && (
          <Dialog open={!!editingKnowledge} onOpenChange={() => setEditingKnowledge(null)}>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit content</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title" htmlFor="edit-title">
                  <Input
                    id="edit-title"
                    value={editingKnowledge.title}
                    onChange={(e) => setEditingKnowledge({ ...editingKnowledge, title: e.target.value })}
                  />
                </Field>
                <Field label="Category" htmlFor="edit-category">
                  <Input
                    id="edit-category"
                    value={editingKnowledge.category || ""}
                    onChange={(e) => setEditingKnowledge({ ...editingKnowledge, category: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Content" htmlFor="edit-content">
                <Textarea
                  id="edit-content"
                  rows={14}
                  value={editingKnowledge.content}
                  onChange={(e) => setEditingKnowledge({ ...editingKnowledge, content: e.target.value })}
                />
              </Field>
              <DialogFooter className="items-center gap-2 sm:justify-between">
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleDeleteKnowledge(editingKnowledge.id)}
                >
                  Delete
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setEditingKnowledge(null)}>
                    Cancel
                  </Button>
                  <Button onClick={handleUpdateKnowledge}>Save</Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* View source */}
        {viewingDoc && (
          <Dialog open={!!viewingDoc} onOpenChange={() => setViewingDoc(null)}>
            <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{viewingDoc.title}</DialogTitle>
                <DialogDescription>
                  {viewingDoc.chunks.length} chunks · {formatNumber(viewingDoc.totalWords)} words
                </DialogDescription>
              </DialogHeader>
              <Segmented
                label="View"
                value={viewDocTab}
                onChange={setViewDocTab}
                options={[
                  { value: "text", label: "Full text" },
                  { value: "chunks", label: "Chunks", count: viewingDoc.chunks.length },
                ]}
              />
              {viewDocTab === "text" ? (
                <pre className={cn(chunkPre, "max-h-[60vh]")}>
                  {viewingDoc.chunks.map((chunk: any) => chunk.content).join("\n\n")}
                </pre>
              ) : (
                <div className="space-y-2">
                  {viewingDoc.chunks.map((chunk: any, idx: number) => (
                    <div key={chunk.id || idx} className="rounded-md border border-border p-3">
                      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          Chunk {idx + 1} of {viewingDoc.chunks.length}
                          {chunk.metadata?.heading ? ` · ${chunk.metadata.heading}` : ""}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setViewingDoc(null);
                            setEditingKnowledge(chunk);
                          }}
                        >
                          Edit
                        </Button>
                      </div>
                      <pre className={chunkPre}>{chunk.content}</pre>
                    </div>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}

        {/* Test search */}
        <Dialog open={showTestSearch} onOpenChange={setShowTestSearch}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Test search</DialogTitle>
              <DialogDescription>See which content the chatbot would use to answer a question.</DialogDescription>
            </DialogHeader>
            <div className="flex gap-2">
              <Input
                placeholder="Ask a question your visitors ask"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleRunTestSearch()}
                aria-label="Question"
              />
              <Button onClick={handleRunTestSearch} disabled={isSearching || !testQuery}>
                {isSearching ? "Searching…" : "Search"}
              </Button>
            </div>
            {testResults && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {testResults.results?.length || 0} match{testResults.results?.length === 1 ? "" : "es"}
                </p>
                {testResults.results?.map((r: any, idx: number) => (
                  <div key={r.id || idx} className="rounded-md border border-border p-3">
                    <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{r.title}</span>
                      <Badge variant="primary">{r.similarityPercentage}% match</Badge>
                    </div>
                    <pre className={chunkPre}>{r.content}</pre>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Re-index */}
        <Dialog open={showReindexModal} onOpenChange={setShowReindexModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Re-index content</DialogTitle>
              <DialogDescription>
                Rebuilds the search embeddings for every chunk. Use it after large edits, after changing the embedding model, or if answers seem out of date. Upload a document again to split it into the newer, smaller passages.
              </DialogDescription>
            </DialogHeader>
            {reindexStatus && (
              <p className="rounded-md bg-muted/50 px-3 py-2 text-sm">Re-indexed {reindexStatus.reindexed} chunks.</p>
            )}
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowReindexModal(false)}>
                Close
              </Button>
              <Button onClick={() => handleTriggerReindex(true)} disabled={isReindexing}>
                {isReindexing ? "Re-indexing…" : "Re-index all"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </PremiumProtection>
  );
}
