"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  Send,
  Users,
  Search,
  FileText,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Sparkles,
  Zap,
  Check,
  Copy,
  Filter,
  ArrowRight,
  Tag,
  Folder,
} from "lucide-react";
import { ROLES } from "@/lib/roles";

interface Template {
  id: string;
  name: string;
  title: string;
  message: string;
  category: string | null;
  tags: string[];
  variables: string[];
  usageCount: number;
}

const AVAILABLE_VARIABLES = [
  { key: "{{userName}}", label: "User Name" },
  { key: "{{userEmail}}", label: "User Email" },
  { key: "{{date}}", label: "Current Date" },
  { key: "{{siteName}}", label: "Site Name" },
];

export default function AdminNotificationsPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [isEditTemplateOpen, setIsEditTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>("all");

  const [notification, setNotification] = useState({ title: "", message: "" });
  const [sendToAll, setSendToAll] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [newTemplate, setNewTemplate] = useState({
    name: "",
    title: "",
    message: "",
    category: "",
    tags: [] as string[],
  });

  useEffect(() => {
    fetchTemplates();
  }, [templateCategoryFilter]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (userSearchQuery.trim().length > 0) {
        searchUsers(userSearchQuery);
      } else {
        setAvailableUsers([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [userSearchQuery]);

  const searchUsers = async (query: string) => {
    try {
      setLoadingUsers(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/super-admin/admins?search=${encodeURIComponent(query)}&limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const list = data.users || data;
        setAvailableUsers(Array.isArray(list) ? list.filter((u: any) => u.role === ROLES.ADMIN) : []);
      }
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const params = new URLSearchParams();
      if (templateCategoryFilter !== "all") params.append("category", templateCategoryFilter);

      const res = await fetch(`/api/super-admin/notification-templates?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setTemplates(await res.json());
      }
    } catch (error) {
      console.error("Failed to fetch templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyTemplate = (t: Template) => {
    setNotification({ title: t.title, message: t.message });
    setSelectedTemplate(t.id);
  };

  const insertVariable = (variable: string) => {
    setNotification((prev) => ({ ...prev, message: prev.message + " " + variable }));
  };

  const sendNotification = async () => {
    if (!notification.title.trim() || !notification.message.trim()) {
      void alertDialog({ title: "Check your input", description: "Title and message are required", tone: "error" });
      return;
    }

    try {
      setSending(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      let userIds: string[] = [];

      if (sendToAll) {
        const res = await fetch("/api/super-admin/admins?limit=500", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const list = data.users || data;
          userIds = (Array.isArray(list) ? list : []).map((u: any) => u.id);
        }
      } else {
        userIds = selectedUserIds;
      }

      if (userIds.length === 0) {
        void alertDialog({ title: "Check your input", description: "Please select recipients or check 'Send to All'", tone: "error" });
        setSending(false);
        return;
      }

      const res = await fetch("/api/super-admin/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userIds, title: notification.title, message: notification.message }),
      });

      if (res.ok) {
        void alertDialog({ title: "Success", description: "Broadcast notification sent successfully!", tone: "success" });
        setNotification({ title: "", message: "" });
        setSelectedUserIds([]);
        setSelectedUsers([]);
        setSendToAll(false);
      } else {
        const error = await res.json();
        void alertDialog({ title: "Something went wrong", description: error.error || "Failed to send notification", tone: "error" });
      }
    } catch (error) {
      console.error("Failed to send notification:", error);
    } finally {
      setSending(false);
    }
  };

  const saveTemplate = async () => {
    if (!newTemplate.name || !newTemplate.title || !newTemplate.message) {
      void alertDialog({ title: "Check your input", description: "Name, title, and message are required", tone: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch("/api/super-admin/notification-templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newTemplate),
      });

      if (res.ok) {
        setIsTemplateDialogOpen(false);
        setNewTemplate({ name: "", title: "", message: "", category: "", tags: [] });
        fetchTemplates();
      }
    } catch (error) {
      console.error("Failed to save template:", error);
    }
  };

  const deleteTemplate = async (id: string) => {
    const confirmed = await confirmDialog({
      title: "Delete template preset?",
      description: "This template preset will be permanently deleted.",
      confirmText: "Delete",
      tone: "destructive",
    });
    if (!confirmed) return;
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/super-admin/notification-templates/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        if (selectedTemplate === id) setSelectedTemplate(null);
      } else {
        const error = await res.json();
        void alertDialog({ title: "Something went wrong", description: error.error || "Failed to delete template", tone: "error" });
      }
    } catch (error) {
      console.error("Failed to delete template:", error);
    }
  };

  const handleOpenEdit = (t: Template) => {
    setEditingTemplate({ ...t });
    setIsEditTemplateOpen(true);
  };

  const updateTemplate = async () => {
    if (!editingTemplate || !editingTemplate.name || !editingTemplate.title || !editingTemplate.message) {
      void alertDialog({ title: "Check your input", description: "Name, title, and message are required", tone: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/super-admin/notification-templates/${editingTemplate.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editingTemplate.name,
          title: editingTemplate.title,
          message: editingTemplate.message,
          category: editingTemplate.category || null,
          tags: editingTemplate.tags || [],
        }),
      });

      if (res.ok) {
        setIsEditTemplateOpen(false);
        setEditingTemplate(null);
        fetchTemplates();
      } else {
        const error = await res.json();
        void alertDialog({ title: "Something went wrong", description: error.error || "Failed to update template", tone: "error" });
      }
    } catch (error) {
      console.error("Failed to update template:", error);
    }
  };

  const [templateSearchQuery, setTemplateSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyMessage = (t: Template) => {
    navigator.clipboard.writeText(`${t.title}\n\n${t.message}`);
    setCopiedId(t.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const categories = Array.from(new Set(templates.map((t) => t.category).filter(Boolean)));

  const filteredTemplates = templates.filter((t) => {
    const query = templateSearchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      t.name.toLowerCase().includes(query) ||
      t.title.toLowerCase().includes(query) ||
      t.message.toLowerCase().includes(query) ||
      (t.category && t.category.toLowerCase().includes(query));

    const matchesCategory =
      templateCategoryFilter === "all" ||
      (t.category && t.category.toLowerCase() === templateCategoryFilter.toLowerCase());

    return matchesSearch && matchesCategory;
  });

  return (
    <SuperAdminLayout
      title="Broadcast Notifications"
      description="Manage templates and send push notifications to organization admins."
    >
      <SuperAdminPageBody>
        <Tabs defaultValue="send" className="space-y-4">
          <Card className="w-full border-border bg-card p-3">
            <TabsList className="inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground border border-border">
              <TabsTrigger
                value="send"
                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-2xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Broadcast</span>
              </TabsTrigger>
              <TabsTrigger
                value="templates"
                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-2xs"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Templates ({templates.length})</span>
              </TabsTrigger>
            </TabsList>
          </Card>

          <TabsContent value="send" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Quick Templates Drawer */}
              <Card className="lg:col-span-4 border-border bg-card">
                <CardHeader className="border-b border-border pb-3">
                  <CardTitle className="font-semibold text-foreground text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" /> Quick Presets
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Pick a template to prefill</p>
                </CardHeader>
                <CardContent className="p-3 space-y-2">
                  <div className="max-h-[420px] overflow-y-auto space-y-2">
                    {templates.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">No presets available</p>
                    ) : (
                      templates.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => applyTemplate(t)}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedTemplate === t.id
                              ? "border-primary bg-primary/5 shadow-2xs"
                              : "border-border/60 hover:bg-muted/40"
                          }`}
                        >
                          <p className="font-bold text-xs text-foreground">{t.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{t.title}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Compose Form */}
              <Card className="lg:col-span-8 border-border bg-card">
                <CardHeader className="border-b border-border pb-3">
                  <CardTitle className="font-semibold text-foreground text-sm flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" /> Compose Broadcast Message
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Send announcement to organization admins</p>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="title" className="text-xs font-medium">Subject / Title</Label>
                    <Input
                      id="title"
                      value={notification.title}
                      onChange={(e) => setNotification({ ...notification, title: e.target.value })}
                      placeholder="Notification title..."
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="message" className="text-xs font-medium">Message Body</Label>
                      <div className="flex gap-1">
                        {AVAILABLE_VARIABLES.map((v) => (
                          <button
                            key={v.key}
                            type="button"
                            onClick={() => insertVariable(v.key)}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted hover:bg-muted/80 border border-border"
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      id="message"
                      value={notification.message}
                      onChange={(e) => setNotification({ ...notification, message: e.target.value })}
                      placeholder="Write message content here..."
                      rows={6}
                      className="text-xs"
                    />
                  </div>

                  <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendToAll}
                        onChange={(e) => setSendToAll(e.target.checked)}
                        className="h-4 w-4 rounded accent-primary"
                      />
                      Broadcast to ALL customer admins
                    </label>

                    {!sendToAll && (
                      <div className="space-y-2 pt-2 border-t border-border">
                        <Input
                          value={userSearchQuery}
                          onChange={(e) => setUserSearchQuery(e.target.value)}
                          placeholder="Search admins by email..."
                          className="h-8 text-xs bg-card"
                        />
                        {selectedUsers.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {selectedUsers.map((u) => (
                              <Badge key={u.id} variant="secondary" className="text-[10px]">
                                {u.email}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsTemplateDialogOpen(true)}
                      className="h-8 text-xs font-medium"
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" /> Save Preset
                    </Button>
                    <Button
                      type="button"
                      onClick={sendNotification}
                      disabled={sending}
                      className="h-8 text-xs font-medium"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      {sending ? "Sending..." : "Send Broadcast"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="templates" className="space-y-6">
            {/* Header & Filter Card */}
            <Card className="border-border bg-card p-5 sm:p-6 shadow-2xs">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <h3 className="text-base font-bold text-foreground">Preset Templates</h3>
                    <Badge variant="secondary" className="text-xs font-semibold px-2.5 py-0.5">
                      {templates.length} Total
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Manage reusable message blueprints, placeholders, and quick dispatch notification presets.
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => setIsTemplateDialogOpen(true)}
                  className="h-9 px-4 text-xs font-semibold shadow-xs gap-1.5 self-start sm:self-auto"
                >
                  <Plus className="h-4 w-4" /> Create Preset Template
                </Button>
              </div>

              {/* Search & Category Filter Bar */}
              <div className="mt-5 pt-4 border-t border-border/60 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                {/* Search Box */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search templates by name, title, category..."
                    value={templateSearchQuery}
                    onChange={(e) => setTemplateSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs bg-muted/20 border-border"
                  />
                  {templateSearchQuery && (
                    <button
                      onClick={() => setTemplateSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Categories Pill Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                  <span className="text-[11px] font-medium text-muted-foreground mr-1 flex items-center gap-1">
                    <Filter className="h-3 w-3" /> Category:
                  </span>
                  <button
                    onClick={() => setTemplateCategoryFilter("all")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                      templateCategoryFilter === "all"
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    All ({templates.length})
                  </button>
                  {categories.map((cat) => {
                    if (!cat) return null;
                    const count = templates.filter((t) => t.category === cat).length;
                    return (
                      <button
                        key={cat}
                        onClick={() => setTemplateCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap capitalize ${
                          templateCategoryFilter === cat
                            ? "bg-primary text-primary-foreground shadow-2xs"
                            : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {cat} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Templates Grid */}
            {filteredTemplates.length === 0 ? (
              <Card className="border-border bg-card p-12 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center mb-3">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <h4 className="text-sm font-semibold text-foreground">No templates found</h4>
                <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                  {templateSearchQuery || templateCategoryFilter !== "all"
                    ? "No templates match your active search query or filter. Try clearing filters."
                    : "You haven't created any preset notification templates yet."}
                </p>
                {templateSearchQuery || templateCategoryFilter !== "all" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTemplateSearchQuery("");
                      setTemplateCategoryFilter("all");
                    }}
                    className="text-xs h-8"
                  >
                    Reset Search & Filters
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setIsTemplateDialogOpen(true)}
                    className="text-xs h-8 gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create First Preset
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTemplates.map((t) => (
                  <Card
                    key={t.id}
                    className="border-border bg-card flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition-all duration-200 group"
                  >
                    <div>
                      {/* Card Header Top */}
                      <CardHeader className="p-4 pb-3 border-b border-border/50 bg-muted/20">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 overflow-hidden">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-xs text-foreground truncate">{t.name}</span>
                              {t.category && (
                                <Badge variant="outline" className="text-[10px] uppercase tracking-wider px-1.5 py-0 font-medium bg-background/80">
                                  {t.category}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-primary/90 truncate">
                              {t.title}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                            <button
                              onClick={() => handleCopyMessage(t)}
                              title="Copy template content"
                              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                              {copiedId === t.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => handleOpenEdit(t)}
                              title="Edit template"
                              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteTemplate(t.id)}
                              title="Delete template"
                              className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </CardHeader>

                      {/* Message Body Preview */}
                      <CardContent className="p-4 space-y-3">
                        <div className="bg-muted/30 p-3 rounded-lg border border-border/40 text-xs text-muted-foreground leading-relaxed font-sans min-h-[75px] max-h-[120px] overflow-y-auto whitespace-pre-wrap">
                          {t.message}
                        </div>

                        {t.tags && t.tags.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pt-1">
                            {t.tags.map((tag, idx) => (
                              <span key={idx} className="inline-flex items-center text-[10px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded border border-border/40">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </div>

                    {/* Action Footer */}
                    <div className="p-4 pt-0">
                      <Button
                        size="sm"
                        className="w-full h-8 text-xs font-semibold gap-1.5 shadow-2xs group-hover:bg-primary"
                        onClick={() => {
                          applyTemplate(t);
                          const sendTab = document.querySelector('[value="send"]') as HTMLElement;
                          if (sendTab) sendTab.click();
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Use Template</span>
                        <ArrowRight className="h-3.5 w-3.5 ml-auto opacity-70 group-hover:translate-x-0.5 transition-transform" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* New Template Modal */}
        <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
          <DialogContent className="sm:max-w-lg rounded-sm border border-border bg-card p-6 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <Plus className="h-4 w-4 text-primary" /> Create Preset Template
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Save notification pattern for future broadcasts and quick team presets.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tName" className="text-xs font-semibold">Template Name *</Label>
                  <Input
                    id="tName"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                    placeholder="e.g. Scheduled Maintenance"
                    className="h-8.5 text-xs bg-muted/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tCategory" className="text-xs font-semibold">Category</Label>
                  <Input
                    id="tCategory"
                    value={newTemplate.category || ""}
                    onChange={(e) => setNewTemplate({ ...newTemplate, category: e.target.value })}
                    placeholder="e.g. system, update, promo"
                    className="h-8.5 text-xs bg-muted/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tTitle" className="text-xs font-semibold">Subject / Title *</Label>
                <Input
                  id="tTitle"
                  value={newTemplate.title}
                  onChange={(e) => setNewTemplate({ ...newTemplate, title: e.target.value })}
                  placeholder="Notification subject line..."
                  className="h-8.5 text-xs bg-muted/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tMsg" className="text-xs font-semibold">Message Content *</Label>
                  <span className="text-[11px] text-muted-foreground">Click variable to insert</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap pb-1">
                  {AVAILABLE_VARIABLES.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() =>
                        setNewTemplate((prev) => ({
                          ...prev,
                          message: prev.message + " " + v.key,
                        }))
                      }
                      className="text-[11px] px-2 py-0.5 rounded bg-muted/70 hover:bg-primary/10 hover:text-primary border border-border/60 transition-colors font-mono"
                    >
                      + {v.key}
                    </button>
                  ))}
                </div>
                <Textarea
                  id="tMsg"
                  value={newTemplate.message}
                  onChange={(e) => setNewTemplate({ ...newTemplate, message: e.target.value })}
                  placeholder="Compose notification message body..."
                  rows={4}
                  className="text-xs bg-muted/20 leading-relaxed"
                />
              </div>

              <div className="flex justify-end items-center gap-2 pt-3 border-t border-border/60">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsTemplateDialogOpen(false)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button size="sm" onClick={saveTemplate} className="h-8 text-xs font-semibold gap-1 px-4">
                  <Save className="h-3.5 w-3.5" /> Save Template
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Template Modal */}
        <Dialog open={isEditTemplateOpen} onOpenChange={setIsEditTemplateOpen}>
          <DialogContent className="sm:max-w-lg rounded-sm border border-border bg-card p-6 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <Edit className="h-4 w-4 text-primary" /> Edit Preset Template
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Update template details and default broadcast messaging.
              </DialogDescription>
            </DialogHeader>
            {editingTemplate && (
              <div className="space-y-4 py-2 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="editName" className="text-xs font-semibold">Template Name *</Label>
                    <Input
                      id="editName"
                      value={editingTemplate.name}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, name: e.target.value })
                      }
                      className="h-8.5 text-xs bg-muted/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="editCategory" className="text-xs font-semibold">Category</Label>
                    <Input
                      id="editCategory"
                      value={editingTemplate.category || ""}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, category: e.target.value })
                      }
                      placeholder="e.g. system, update"
                      className="h-8.5 text-xs bg-muted/20"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editTitle" className="text-xs font-semibold">Subject / Title *</Label>
                  <Input
                    id="editTitle"
                    value={editingTemplate.title}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, title: e.target.value })
                    }
                    className="h-8.5 text-xs bg-muted/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="editMsg" className="text-xs font-semibold">Message Content *</Label>
                    <span className="text-[11px] text-muted-foreground">Click variable to insert</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap pb-1">
                    {AVAILABLE_VARIABLES.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() =>
                          setEditingTemplate((prev) =>
                            prev ? { ...prev, message: prev.message + " " + v.key } : null
                          )
                        }
                        className="text-[11px] px-2 py-0.5 rounded bg-muted/70 hover:bg-primary/10 hover:text-primary border border-border/60 transition-colors font-mono"
                      >
                        + {v.key}
                      </button>
                    ))}
                  </div>
                  <Textarea
                    id="editMsg"
                    value={editingTemplate.message}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, message: e.target.value })
                    }
                    rows={4}
                    className="text-xs bg-muted/20 leading-relaxed"
                  />
                </div>

                <div className="flex justify-end items-center gap-2 pt-3 border-t border-border/60">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditTemplateOpen(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={updateTemplate} className="h-8 text-xs font-semibold gap-1 px-4">
                    <Save className="h-3.5 w-3.5" /> Update Template
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
