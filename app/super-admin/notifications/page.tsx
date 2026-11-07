"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  EmptyState,
  Field,
  LoadingRows,
  Panel,
  SearchField,
  Toolbar,
  formatNumber,
} from "@/components/console/page";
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
      const res = await fetch(`/api/super-admin/admins?search=${encodeURIComponent(query)}&limit=50`);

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
      const params = new URLSearchParams();
      if (templateCategoryFilter !== "all") params.append("category", templateCategoryFilter);

      const res = await fetch(`/api/super-admin/notification-templates?${params}`);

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
      let userIds: string[] = [];

      if (sendToAll) {
        const res = await fetch("/api/super-admin/admins?limit=500");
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
        headers: { "Content-Type": "application/json" },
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
      const res = await fetch("/api/super-admin/notification-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      const res = await fetch(`/api/super-admin/notification-templates/${id}`, {
        method: "DELETE",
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
      const res = await fetch(`/api/super-admin/notification-templates/${editingTemplate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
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

  const [tab, setTab] = useState("send");

  const toggleRecipient = (user: any) => {
    const selected = selectedUserIds.includes(user.id);
    setSelectedUserIds((ids) => (selected ? ids.filter((id) => id !== user.id) : [...ids, user.id]));
    setSelectedUsers((users) => (selected ? users.filter((u) => u.id !== user.id) : [...users, user]));
  };

  const templateFields = (
    value: { name: string; title: string; message: string; category: string | null },
    set: (next: any) => void,
    idPrefix: string
  ) => (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Template name" htmlFor={`${idPrefix}-name`}>
          <Input id={`${idPrefix}-name`} value={value.name} onChange={(e) => set({ ...value, name: e.target.value })} />
        </Field>
        <Field label="Category" htmlFor={`${idPrefix}-category`} hint="Optional">
          <Input
            id={`${idPrefix}-category`}
            value={value.category || ""}
            onChange={(e) => set({ ...value, category: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Title" htmlFor={`${idPrefix}-title`}>
        <Input id={`${idPrefix}-title`} value={value.title} onChange={(e) => set({ ...value, title: e.target.value })} />
      </Field>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={`${idPrefix}-message`}>Message</Label>
          <div className="flex flex-wrap gap-1">
            {AVAILABLE_VARIABLES.map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => set({ ...value, message: value.message + v.key })}
                className="rounded border border-border px-1.5 py-0.5 font-mono text-xs text-muted-foreground hover:bg-muted"
              >
                {v.key}
              </button>
            ))}
          </div>
        </div>
        <Textarea id={`${idPrefix}-message`} rows={6} value={value.message} onChange={(e) => set({ ...value, message: e.target.value })} />
      </div>
    </div>
  );

  return (
    <SuperAdminLayout title="Announcements" description="Send in-app notifications to customer workspaces.">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="send">Compose</TabsTrigger>
          <TabsTrigger value="templates">Templates · {templates.length}</TabsTrigger>
        </TabsList>

        <TabsContent value="send">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <Panel
              title="New announcement"
              footer={
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsTemplateDialogOpen(true)}>
                    Save as template
                  </Button>
                  <Button onClick={sendNotification} disabled={sending}>
                    {sending ? "Sending…" : sendToAll ? "Send to all customers" : `Send to ${selectedUsers.length} selected`}
                  </Button>
                </div>
              }
            >
              <div className="space-y-5">
                {templates.length > 0 ? (
                  <Field label="Start from a template" htmlFor="template-pick" hint="Optional">
                    <select
                      id="template-pick"
                      className="native-select"
                      value={selectedTemplate ?? ""}
                      onChange={(e) => {
                        const t = templates.find((item) => item.id === e.target.value);
                        if (t) applyTemplate(t);
                      }}
                    >
                      <option value="">Blank announcement</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}

                <Field label="Title" htmlFor="title">
                  <Input
                    id="title"
                    value={notification.title}
                    onChange={(e) => setNotification({ ...notification, title: e.target.value })}
                  />
                </Field>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="message">Message</Label>
                    <div className="flex flex-wrap gap-1">
                      {AVAILABLE_VARIABLES.map((v) => (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => insertVariable(v.key)}
                          title={v.label}
                          className="rounded border border-border px-1.5 py-0.5 font-mono text-xs text-muted-foreground hover:bg-muted"
                        >
                          {v.key}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Textarea
                    id="message"
                    rows={6}
                    value={notification.message}
                    onChange={(e) => setNotification({ ...notification, message: e.target.value })}
                  />
                </div>

                <fieldset className="space-y-3">
                  <legend className="sr-only">Recipients</legend>
                  <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
                    <div>
                      <Label htmlFor="sendToAll">Send to every customer</Label>
                      <p className="mt-1 text-xs text-muted-foreground">Turn off to choose specific workspaces.</p>
                    </div>
                    <Switch id="sendToAll" checked={sendToAll} onCheckedChange={setSendToAll} />
                  </div>

                  {!sendToAll && (
                    <div className="space-y-3">
                      <SearchField
                        value={userSearchQuery}
                        onChange={setUserSearchQuery}
                        placeholder="Search customers by email"
                        className="sm:w-full"
                      />
                      {selectedUsers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {selectedUsers.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => toggleRecipient(u)}
                              className="inline-flex items-center gap-1 rounded border border-border bg-muted/50 px-2 py-0.5 text-xs hover:bg-muted"
                              aria-label={`Remove ${u.email}`}
                            >
                              {u.email}
                              <X className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      )}
                      {userSearchQuery.trim() ? (
                        <div className="max-h-56 overflow-y-auto rounded-md border border-border">
                          {loadingUsers ? (
                            <p className="px-3 py-3 text-sm text-muted-foreground">Searching…</p>
                          ) : availableUsers.length === 0 ? (
                            <p className="px-3 py-3 text-sm text-muted-foreground">No customers found.</p>
                          ) : (
                            <ul className="divide-y divide-border">
                              {availableUsers.map((u) => (
                                <li key={u.id}>
                                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/40">
                                    <input
                                      type="checkbox"
                                      checked={selectedUserIds.includes(u.id)}
                                      onChange={() => toggleRecipient(u)}
                                      className="h-4 w-4 accent-primary"
                                    />
                                    <span className="min-w-0 flex-1 truncate">{u.email}</span>
                                    {u.name ? <span className="truncate text-xs text-muted-foreground">{u.name}</span> : null}
                                  </label>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}
                </fieldset>
              </div>
            </Panel>

            <div className="lg:sticky lg:top-4 lg:self-start">
              <Panel title="Preview" description="How it appears in the notification menu.">
                <div className="overflow-hidden rounded-lg border border-border shadow-sm">
                  <div className="flex items-center justify-between border-b border-border bg-canvas px-4 py-2.5">
                    <p className="text-sm font-semibold">Notifications</p>
                    <span className="rounded-full bg-blue-600 px-1.5 text-[10px] font-semibold leading-4 text-white">New</span>
                  </div>
                  <div className="flex gap-3 bg-blue-50/40 px-4 py-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{notification.title || "Announcement title"}</p>
                      <p className="mt-0.5 whitespace-pre-wrap text-xs text-muted-foreground">
                        {notification.message || "Your message will appear here."}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground/80">Just now</p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {sendToAll ? "Goes to every customer workspace." : `Goes to ${selectedUsers.length} selected workspace${selectedUsers.length === 1 ? "" : "s"}.`}
                </p>
              </Panel>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <Toolbar>
              <SearchField value={templateSearchQuery} onChange={setTemplateSearchQuery} placeholder="Search templates" />
              <select
                aria-label="Category"
                value={templateCategoryFilter}
                onChange={(e) => setTemplateCategoryFilter(e.target.value)}
                className="native-select w-auto min-w-[150px]"
              >
                <option value="all">All categories</option>
                {categories.map((cat) => (
                  <option key={cat as string} value={cat as string}>
                    {cat}
                  </option>
                ))}
              </select>
              <Button className="ml-auto" onClick={() => setIsTemplateDialogOpen(true)}>New template</Button>
          </Toolbar>

          <Panel flush>
            {loading ? (
              <LoadingRows rows={4} />
            ) : filteredTemplates.length === 0 ? (
              <EmptyState
                title={templates.length === 0 ? "No templates yet" : "No templates match"}
                description="Save announcements you send often as templates."
              />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Template</TH>
                    <TH>Category</TH>
                    <TH className="text-right">Used</TH>
                    <TH className="text-right">
                      <span className="sr-only">Actions</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {filteredTemplates.map((t) => (
                    <TR key={t.id}>
                      <TD className="max-w-[420px]">
                        <p className="truncate font-medium">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{t.title}</p>
                      </TD>
                      <TD className="text-muted-foreground">{t.category || "—"}</TD>
                      <TD className="text-right tabular-nums">{formatNumber(t.usageCount)}</TD>
                      <TD>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              applyTemplate(t);
                              setTab("send");
                            }}
                          >
                            Use
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleCopyMessage(t)}>
                            {copiedId === t.id ? "Copied" : "Copy"}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(t)}>
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteTemplate(t.id)}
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
        </TabsContent>
      </Tabs>

      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New template</DialogTitle>
            <DialogDescription>Reusable announcement text. Variables are filled in per customer.</DialogDescription>
          </DialogHeader>
          {templateFields(newTemplate, setNewTemplate, "new")}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsTemplateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveTemplate}>Save template</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditTemplateOpen} onOpenChange={setIsEditTemplateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit template</DialogTitle>
          </DialogHeader>
          {editingTemplate ? templateFields(editingTemplate, setEditingTemplate, "edit") : null}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsEditTemplateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={updateTemplate}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
