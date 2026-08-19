"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { ROLES } from "@/lib/roles";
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
  User,
  CheckCircle,
  AlertCircle,
  Search,
  FileText,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Sparkles,
  Mail,
} from "lucide-react";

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
  { key: "{{userName}}", label: "User Name", description: "User's name" },
  { key: "{{userEmail}}", label: "User Email", description: "User's email" },
  { key: "{{date}}", label: "Current Date", description: "Current date" },
  { key: "{{time}}", label: "Current Time", description: "Current time" },
  { key: "{{siteName}}", label: "Site Name", description: "Site name" },
];

export default function AdminNotificationsPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [isEditTemplateOpen, setIsEditTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>("all");
  
  // Send notification states
  const [notification, setNotification] = useState({
    title: "",
    message: "",
  });
  const [sendToAll, setSendToAll] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]); // Store full user objects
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

  // Fetch users when search query changes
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
        // API returns { users: [...], pagination: {...} }
        const users = data.users || data;
        setAvailableUsers(Array.isArray(users) ? users.filter((u: any) => u.role === ROLES.ADMIN) : []);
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
      if (!token) {
        router.push("/login");
        return;
      }

      const params = new URLSearchParams();
      if (templateCategoryFilter !== "all") {
        params.append("category", templateCategoryFilter);
      }

      const res = await fetch(`/api/super-admin/notification-templates?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error("Failed to fetch templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyTemplate = (template: Template) => {
    setNotification({
      title: template.title,
      message: template.message,
    });
    setSelectedTemplate(template.id);
    
    // Update usage count
    updateTemplateUsage(template.id);
  };

  const updateTemplateUsage = async (templateId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const template = templates.find((t) => t.id === templateId);
      if (!template) return;

      await fetch(`/api/super-admin/notification-templates/${templateId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...template,
          usageCount: template.usageCount + 1,
        }),
      });

      fetchTemplates();
    } catch (error) {
      console.error("Failed to update template usage:", error);
    }
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById("message") as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = notification.message;
      const newText = text.substring(0, start) + variable + text.substring(end);
      setNotification({ ...notification, message: newText });
      
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    }
  };

  const sendNotification = async () => {
    if (!notification.title.trim() || !notification.message.trim()) {
      alert("Title and message are required");
      return;
    }

    if (!sendToAll && selectedUserIds.length === 0) {
      alert("Please select users or select 'Send to All'");
      return;
    }

    try {
      setSending(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      let userIds: string[] = [];

      if (sendToAll) {
        // Get all users (paginated, fetch all pages)
        let allUsers: any[] = [];
        let page = 1;
        let hasMore = true;

        while (hasMore) {
          const usersRes = await fetch(`/api/super-admin/admins?page=${page}&limit=100`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (usersRes.ok) {
            const data = await usersRes.json();
            // API returns { users: [...], pagination: {...} }
            const users = data.users || data;
            const userArray = Array.isArray(users) ? users : [];
            allUsers = [...allUsers, ...userArray];
            hasMore = data.pagination?.hasNextPage || false;
            page++;
          } else {
            hasMore = false;
          }
        }

        userIds = allUsers
          .filter((u: any) => u.role === ROLES.ADMIN)
          .map((u: any) => u.id);
      } else if (selectedUserIds.length > 0) {
        // Use selected user IDs
        userIds = selectedUserIds;
      } else {
        alert("Please select users or select 'Send to All'");
        setSending(false);
        return;
      }

      if (userIds.length === 0) {
        alert("No valid users found");
        setSending(false);
        return;
      }

      console.log("Sending notification to users:", userIds.length, "users");

      const res = await fetch("/api/super-admin/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userIds,
          title: notification.title,
          message: notification.message,
        }),
      });

      console.log("Notification response status:", res.status);

      if (res.ok) {
        const data = await res.json();
        alert(data.message || "Notification sent successfully!");
        
        // Reset form
        setNotification({
          title: "",
          message: "",
        });
        setSendToAll(false);
        setSelectedUserIds([]);
        setSelectedUsers([]);
        setUserSearchQuery("");
        setSelectedTemplate(null);
      } else {
        const errorData = await res.json().catch(() => ({ error: `HTTP ${res.status}: ${res.statusText}` }));
        console.error("Notification API error:", errorData);
        alert(errorData.error || `Failed to send notification (${res.status})`);
      }
    } catch (error: any) {
      console.error("Failed to send notification:", error);
      alert(`Failed to send notification: ${error.message || "Unknown error"}`);
    } finally {
      setSending(false);
    }
  };

  const saveTemplate = async () => {
    if (!newTemplate.name || !newTemplate.title || !newTemplate.message) {
      alert("Name, title, and message are required");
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
        setNewTemplate({
          name: "",
          title: "",
          message: "",
          category: "",
          tags: [],
        });
        fetchTemplates();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to save template");
      }
    } catch (error) {
      console.error("Failed to save template:", error);
      alert("Failed to save template");
    }
  };

  const updateTemplate = async () => {
    if (!editingTemplate) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/super-admin/notification-templates/${editingTemplate.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editingTemplate),
      });

      if (res.ok) {
        setIsEditTemplateOpen(false);
        setEditingTemplate(null);
        fetchTemplates();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to update template");
      }
    } catch (error) {
      console.error("Failed to update template:", error);
      alert("Failed to update template");
    }
  };

  const deleteTemplate = async (templateId: string) => {
    if (!confirm("Are you sure you want to delete this template?")) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/super-admin/notification-templates/${templateId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        fetchTemplates();
      } else {
        const error = await res.json();
        alert(error.error || "Failed to delete template");
      }
    } catch (error) {
      console.error("Failed to delete template:", error);
      alert("Failed to delete template");
    }
  };

  const saveCurrentAsTemplate = () => {
    if (!notification.title || !notification.message) {
      alert("Please fill in title and message first");
      return;
    }
    setNewTemplate({
      name: "",
      title: notification.title,
      message: notification.message,
      category: "",
      tags: [],
    });
    setIsTemplateDialogOpen(true);
  };

  const categories = Array.from(new Set(templates.map((t) => t.category).filter(Boolean)));

  if (loading) {
    return (
      <SuperAdminLayout
        title="Notifications"
        description="Manage templates and send notifications to users"
      >
        <SuperAdminPageBody>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
              <p className="text-muted-foreground">Loading...</p>
            </div>
          </div>
        </SuperAdminPageBody>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout
      title="Notifications"
      description="Manage templates and send notifications to users"
    >
      <SuperAdminPageBody>
        <Tabs defaultValue="send" className="space-y-4">
          {/* Horizontal tabs styled like left sidebar nav */}
          <TabsList className="grid h-auto w-full grid-cols-2 gap-0.5 rounded-xl border border-gray-200 bg-white p-0.5">
            <TabsTrigger
              value="send"
              className="inline-flex w-full items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium shadow-none transition-colors text-gray-700 hover:bg-gray-100 hover:text-gray-900 data-[state=active]:bg-none data-[state=active]:bg-brand-blue/10 data-[state=active]:from-transparent data-[state=active]:to-transparent data-[state=active]:text-brand-blue-dark data-[state=active]:shadow-none"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>Send Notification</span>
            </TabsTrigger>
            <TabsTrigger
              value="templates"
              className="inline-flex w-full items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium shadow-none transition-colors text-gray-700 hover:bg-gray-100 hover:text-gray-900 data-[state=active]:bg-none data-[state=active]:bg-brand-blue/10 data-[state=active]:from-transparent data-[state=active]:to-transparent data-[state=active]:text-brand-blue-dark data-[state=active]:shadow-none"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span>Manage Templates</span>
            </TabsTrigger>
          </TabsList>

          {/* Send Notification Tab */}
          <TabsContent value="send" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Template Selection (Optional) */}
              <section className="space-y-3 sm:space-y-4">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-semibold">
                    <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Select Template (Optional)</span>
                    <span className="sm:hidden">Templates</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Pick a template to prefill the form
                  </p>
                </div>
                <Select value={templateCategoryFilter} onValueChange={setTemplateCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat || ""}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="max-h-[300px] sm:max-h-[500px] overflow-y-auto divide-y border-t border-gray-200">
                  {templates.length === 0 ? (
                    <p className="text-[11px] sm:text-xs text-muted-foreground text-center py-6 sm:py-8">
                      No templates available
                    </p>
                  ) : (
                    templates.map((template) => (
                      <div
                        key={template.id}
                        className={`p-2.5 sm:p-3 cursor-pointer transition-colors ${
                          selectedTemplate === template.id
                            ? "bg-primary/10"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => applyTemplate(template)}
                      >
                        <h4 className="font-semibold text-[11px] sm:text-xs">{template.name}</h4>
                        {template.category && (
                          <Badge variant="outline" className="mt-1 text-[10px] sm:text-xs">
                            {template.category}
                          </Badge>
                        )}
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground line-clamp-2 mt-1">{template.title}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Notification Form */}
              <section className="lg:col-span-2 space-y-3 sm:space-y-4 lg:border-l lg:border-gray-200 lg:pl-6">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-semibold">
                    <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    Notification Details
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Compose and send a notification
                  </p>
                </div>
                <div>
                  <Label htmlFor="title" className="text-xs">Title *</Label>
                  <Input
                    id="title"
                    value={notification.title}
                    onChange={(e) =>
                      setNotification({ ...notification, title: e.target.value })
                    }
                    placeholder="Notification title"
                    className="h-10 text-sm sm:text-base"
                  />
                </div>

                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                    <Label htmlFor="message" className="text-xs">Message *</Label>
                    <div className="flex gap-1 flex-wrap">
                      {AVAILABLE_VARIABLES.map((variable) => (
                        <Button
                          key={variable.key}
                          variant="outline"
                          size="sm"
                          className="text-[10px] sm:text-xs h-6 sm:h-7 px-2"
                          onClick={() => insertVariable(variable.key)}
                          title={variable.description}
                        >
                          <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
                          <span className="hidden sm:inline">{variable.label}</span>
                          <span className="sm:hidden">{variable.label.replace('User ', '').replace('Current ', '').replace('Site ', '')}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                  <Textarea
                    id="message"
                    value={notification.message}
                    onChange={(e) =>
                      setNotification({ ...notification, message: e.target.value })
                    }
                    placeholder="Notification message. Use variables like {{userName}}, {{userEmail}}, {{date}}, {{time}}, {{siteName}}"
                    rows={6}
                    className="text-sm sm:text-base"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Click variable buttons above to insert them into your message
                  </p>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-2 py-2">
                    <input
                      type="checkbox"
                      id="sendToAll"
                      checked={sendToAll}
                      onChange={(e) => {
                        setSendToAll(e.target.checked);
                        if (e.target.checked) {
                          setSelectedUserIds([]);
                          setSelectedUsers([]);
                          setUserSearchQuery("");
                        }
                      }}
                      className="rounded"
                    />
                    <Label htmlFor="sendToAll" className="cursor-pointer flex-1 text-xs">
                      Send to all users
                    </Label>
                  </div>

                  {!sendToAll && (
                    <div className="space-y-3 sm:space-y-4">
                      {/* User Search and Selection */}
                      <div>
                        <Label htmlFor="userSearch" className="text-xs">Search and Select Users</Label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                          <Input
                            id="userSearch"
                            value={userSearchQuery}
                            onChange={(e) => setUserSearchQuery(e.target.value)}
                            placeholder="Search users..."
                            className="pl-9 sm:pl-10 h-10 text-sm sm:text-base"
                          />
                        </div>
                        
                        {/* User Search Results */}
                        {userSearchQuery.trim().length > 0 && (
                          <div className="mt-2 border-t border-gray-200 max-h-60 overflow-y-auto">
                            {loadingUsers ? (
                              <div className="p-4 text-center text-[11px] text-muted-foreground">
                                Searching...
                              </div>
                            ) : availableUsers.length === 0 ? (
                              <div className="p-4 text-center text-[11px] text-muted-foreground">
                                No users found
                              </div>
                            ) : (
                              <div className="divide-y">
                                {availableUsers.map((user) => {
                                  const isSelected = selectedUserIds.includes(user.id);
                                  return (
                                    <div
                                      key={user.id}
                                      className={`p-3 cursor-pointer hover:bg-muted transition-colors ${
                                        isSelected ? "bg-primary/10" : ""
                                      }`}
                                      onClick={() => {
                                        if (isSelected) {
                                          setSelectedUserIds(selectedUserIds.filter(id => id !== user.id));
                                          setSelectedUsers(selectedUsers.filter(u => u.id !== user.id));
                                        } else {
                                          setSelectedUserIds([...selectedUserIds, user.id]);
                                          setSelectedUsers([...selectedUsers, user]);
                                        }
                                      }}
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                          <p className="font-medium text-xs">{user.name || "No name"}</p>
                                          <p className="text-[11px] text-muted-foreground">{user.email}</p>
                                        </div>
                                        {isSelected && (
                                          <CheckCircle className="h-5 w-5 text-primary" />
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Selected Users */}
                        {selectedUsers.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs font-medium mb-2">
                              Selected Users ({selectedUsers.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {selectedUsers.map((user) => (
                                <Badge
                                  key={user.id}
                                  variant="secondary"
                                  className="flex items-center gap-1 pr-1"
                                >
                                  {user.name || user.email}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedUserIds(selectedUserIds.filter(id => id !== user.id));
                                      setSelectedUsers(selectedUsers.filter(u => u.id !== user.id));
                                    }}
                                    className="ml-1 hover:bg-destructive/20 rounded-full p-0.5"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    variant="outline"
                    onClick={saveCurrentAsTemplate}
                    disabled={!notification.title.trim() || !notification.message.trim()}
                    className="flex-1 h-10 text-sm"
                  >
                    <Save className="mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Save as Template</span>
                    <span className="sm:hidden">Save Template</span>
                  </Button>
                  <Button
                    onClick={sendNotification}
                    disabled={sending || !notification.title.trim() || !notification.message.trim()}
                    className="flex-1 h-10 text-sm"
                  >
                    <Send className="mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {sending ? "Sending..." : "Send Notification"}
                  </Button>
                </div>
              </section>
            </div>
          </TabsContent>

          {/* Manage Templates Tab */}
          <TabsContent value="templates" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-size-page-title">Notification Templates</h2>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                  Create and manage notification templates
                </p>
              </div>
              <Button onClick={() => setIsTemplateDialogOpen(true)} className="self-start sm:self-auto">
                <Plus className="mr-2 h-4 w-4" />
                New Template
              </Button>
            </div>

            <div className="flex gap-2 sm:gap-4">
              <Select value={templateCategoryFilter} onValueChange={setTemplateCategoryFilter}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat || ""}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="divide-y border-t border-gray-200">
              {templates.length === 0 ? (
                <div className="py-8 sm:py-12 text-center">
                  <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-muted-foreground" />
                  <p className="text-xs sm:text-base text-muted-foreground mb-3 sm:mb-4">No templates yet</p>
                  <Button onClick={() => setIsTemplateDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Template
                  </Button>
                </div>
              ) : (
                templates.map((template) => (
                  <div key={template.id} className="py-4 sm:py-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold truncate">{template.name}</h3>
                        {template.category && (
                          <Badge variant="outline" className="mt-1.5 sm:mt-2 text-xs">
                            {template.category}
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-0.5 sm:gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 sm:h-8 sm:w-8"
                          onClick={() => {
                            setEditingTemplate(template);
                            setIsEditTemplateOpen(true);
                          }}
                        >
                          <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 sm:h-8 sm:w-8"
                          onClick={() => deleteTemplate(template.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-xs font-medium mb-1 mt-2">{template.title}</p>
                    <p className="text-[10px] sm:text-[11px] text-muted-foreground line-clamp-3 mb-2 sm:mb-3">
                      {template.message}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-[11px] text-muted-foreground">
                        Used {template.usageCount} time{template.usageCount !== 1 ? "s" : ""}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => {
                          setSelectedTemplate(template.id);
                          applyTemplate(template);
                          // Switch to send tab
                          const sendTab = document.querySelector('[value="send"]') as HTMLElement;
                          if (sendTab) sendTab.click();
                        }}
                      >
                        Use
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SuperAdminPageBody>

      {/* Create Template Dialog */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="w-[95vw] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-size-section-title">Create Notification Template</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Save this notification as a reusable template
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="templateName">Template Name *</Label>
              <Input
                id="templateName"
                value={newTemplate.name}
                onChange={(e) =>
                  setNewTemplate({ ...newTemplate, name: e.target.value })
                }
                placeholder="e.g., Welcome Message, System Update"
              />
            </div>
            <div>
              <Label htmlFor="templateCategory">Category</Label>
              <Input
                id="templateCategory"
                value={newTemplate.category}
                onChange={(e) =>
                  setNewTemplate({ ...newTemplate, category: e.target.value })
                }
                placeholder="e.g., Welcome, Update, Alert"
              />
            </div>
            <div>
              <Label htmlFor="templateTitle">Title *</Label>
              <Input
                id="templateTitle"
                value={newTemplate.title}
                onChange={(e) =>
                  setNewTemplate({ ...newTemplate, title: e.target.value })
                }
                placeholder="Template title"
              />
            </div>
            <div>
              <Label htmlFor="templateMessage">Message *</Label>
              <Textarea
                id="templateMessage"
                value={newTemplate.message}
                onChange={(e) =>
                  setNewTemplate({ ...newTemplate, message: e.target.value })
                }
                placeholder="Template message"
                rows={6}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsTemplateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={saveTemplate}>
                <Save className="mr-2 h-4 w-4" />
                Save Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Template Dialog */}
      <Dialog open={isEditTemplateOpen} onOpenChange={setIsEditTemplateOpen}>
        <DialogContent className="w-[95vw] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-size-section-title">Edit Template</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Update notification template
            </DialogDescription>
          </DialogHeader>
          {editingTemplate && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="editTemplateName">Template Name *</Label>
                <Input
                  id="editTemplateName"
                  value={editingTemplate.name}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, name: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="editTemplateCategory">Category</Label>
                <Input
                  id="editTemplateCategory"
                  value={editingTemplate.category || ""}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, category: e.target.value || null })
                  }
                />
              </div>
              <div>
                <Label htmlFor="editTemplateTitle">Title *</Label>
                <Input
                  id="editTemplateTitle"
                  value={editingTemplate.title}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, title: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="editTemplateMessage">Message *</Label>
                <Textarea
                  id="editTemplateMessage"
                  value={editingTemplate.message}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, message: e.target.value })
                  }
                  rows={6}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditTemplateOpen(false);
                    setEditingTemplate(null);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={updateTemplate}>
                  <Save className="mr-2 h-4 w-4" />
                  Update Template
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
