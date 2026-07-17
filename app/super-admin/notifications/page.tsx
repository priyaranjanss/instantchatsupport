"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout from "@/components/super-admin-layout";
import { ROLES } from "@/lib/roles";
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
      <SuperAdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
            Notifications
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Manage templates and send notifications to users
          </p>
        </div>

        <Tabs defaultValue="send" className="space-y-4 sm:space-y-6">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="send" className="text-xs sm:text-sm">
              <Send className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">Send </span>Notification
            </TabsTrigger>
            <TabsTrigger value="templates" className="text-xs sm:text-sm">
              <FileText className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">Manage </span>Templates
            </TabsTrigger>
          </TabsList>

          {/* Send Notification Tab */}
          <TabsContent value="send" className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Template Selection (Optional) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="hidden sm:inline">Select Template (Optional)</span>
                    <span className="sm:hidden">Templates</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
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

                  <div className="max-h-[300px] sm:max-h-[500px] overflow-y-auto space-y-2">
                    {templates.length === 0 ? (
                      <p className="text-xs sm:text-sm text-muted-foreground text-center py-6 sm:py-8">
                        No templates available
                      </p>
                    ) : (
                      templates.map((template) => (
                        <div
                          key={template.id}
                          className={`p-2.5 sm:p-3 border rounded-lg cursor-pointer transition-all ${
                            selectedTemplate === template.id
                              ? "bg-primary text-primary-foreground border-primary"
                              : "hover:bg-muted"
                          }`}
                          onClick={() => applyTemplate(template)}
                        >
                          <h4 className="font-semibold text-xs sm:text-sm">{template.name}</h4>
                          {template.category && (
                            <Badge variant="outline" className="mt-1 text-[10px] sm:text-xs">
                              {template.category}
                            </Badge>
                          )}
                          <p className="text-[10px] sm:text-xs opacity-70 line-clamp-2 mt-1">{template.title}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Notification Form */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                    Notification Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div>
                    <Label htmlFor="title" className="text-sm">Title *</Label>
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
                      <Label htmlFor="message" className="text-sm">Message *</Label>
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
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                      Click variable buttons above to insert them into your message
                    </p>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex items-center gap-2 p-3 sm:p-4 border rounded-lg bg-muted/50">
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
                      <Label htmlFor="sendToAll" className="cursor-pointer flex-1 text-sm">
                        Send to all users
                      </Label>
                    </div>

                    {!sendToAll && (
                      <div className="space-y-3 sm:space-y-4">
                        {/* User Search and Selection */}
                        <div>
                          <Label htmlFor="userSearch" className="text-sm">Search and Select Users</Label>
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
                            <div className="mt-2 border rounded-lg max-h-60 overflow-y-auto bg-background">
                              {loadingUsers ? (
                                <div className="p-4 text-center text-sm text-muted-foreground">
                                  Searching...
                                </div>
                              ) : availableUsers.length === 0 ? (
                                <div className="p-4 text-center text-sm text-muted-foreground">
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
                                            <p className="font-medium text-sm">{user.name || "No name"}</p>
                                            <p className="text-xs text-muted-foreground">{user.email}</p>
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
                              <p className="text-sm font-medium mb-2">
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
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Manage Templates Tab */}
          <TabsContent value="templates" className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Notification Templates</h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {templates.length === 0 ? (
                <Card className="col-span-full">
                  <CardContent className="p-8 sm:p-12 text-center">
                    <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 text-muted-foreground" />
                    <p className="text-sm sm:text-base text-muted-foreground mb-3 sm:mb-4">No templates yet</p>
                    <Button onClick={() => setIsTemplateDialogOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Your First Template
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                templates.map((template) => (
                  <Card key={template.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-base sm:text-lg truncate">{template.name}</CardTitle>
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
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs sm:text-sm font-medium mb-1">{template.title}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground line-clamp-3 mb-2 sm:mb-3">
                        {template.message}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] sm:text-xs text-muted-foreground">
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
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Template Dialog */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="w-[95vw] max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Create Notification Template</DialogTitle>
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
            <DialogTitle className="text-lg sm:text-xl">Edit Template</DialogTitle>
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
