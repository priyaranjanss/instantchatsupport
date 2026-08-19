"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { 
  Users, 
  Search, 
  Trash2, 
  Shield, 
  MoreVertical,
  Bot,
  MessageCircle,
  UserCheck,
  Eye,
  ChevronRight,
  User,
  BarChart3,
  ChevronLeft
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isSuperAdmin } from "@/lib/roles";

interface User {
  id: string;
  email: string;
  name: string | null;
  role: string;
  isSuspended?: boolean;
  createdAt: string;
  subscription?: {
    id: string;
    plan: string;
    status: string;
    stripeCustomerId?: string | null;
    stripeSubscriptionId?: string | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    createdAt: string;
  };
  _count?: {
    chatbots: number;
    conversations: number;
    leads: number;
  };
}

interface UserDetails extends Omit<User, 'subscription'> {
  chatbots: Array<{
    id: string;
    name: string;
    isActive: boolean;
    createdAt: string;
  }>;
  conversations: Array<{
    id: string;
    status: string;
    createdAt: string;
    _count: {
      messages: number;
    };
  }>;
  leads: Array<{
    id: string;
    status: string;
    createdAt: string;
  }>;
  subscription: {
    id: string;
    plan: string;
    status: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
}

export default function AdminsManagerPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(20);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        if (!isSuperAdmin(payload.role)) {
          router.push("/login");
          return;
        }
      } catch (error) {
        router.push("/login");
        return;
      }
    } else {
      router.push("/login");
      return;
    }

    fetchUsers();
  }, [router, page, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        role: "ADMIN",
      });
      if (searchTerm) {
        params.append("search", searchTerm);
      }
      
      const response = await fetch(`/api/super-admin/admins?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
        setTotal(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };


  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this admin?")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/admins/${userId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setUsers(users.filter((u) => u.id !== userId));
        alert("Admin deleted successfully!");
      } else {
        alert("Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Error deleting user");
    }
  };

  const handleToggleSuspend = async (user: User) => {
    const suspend = !user.isSuspended;
    const reason = suspend
      ? prompt("Suspension reason (optional):") ?? undefined
      : undefined;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/admins/${user.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isSuspended: suspend,
          suspensionReason: reason,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUsers((prev) =>
          prev.map((u) =>
            u.id === user.id ? { ...u, isSuspended: data.user.isSuspended } : u
          )
        );
      } else {
        const data = await response.json();
        alert(data.error || "Failed to update account status");
      }
    } catch (error) {
      console.error("Error updating suspension:", error);
      alert("Error updating account status");
    }
  };

  const handleViewDetails = async (userId: string) => {
    setLoadingDetails(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/admins/${userId}/details`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedUser(data);
        setDetailsDialogOpen(true);
      } else {
        alert("Failed to load user details");
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
      alert("Error loading user details");
    } finally {
      setLoadingDetails(false);
    }
  };

  // Search is now handled on backend, no need for client-side filtering
  const filteredUsers = users;

  if (loading) {
    return (
      <SuperAdminLayout
        title="Admins Manager"
        description="Customer accounts — view plans, status, and chatbots"
      >
        <SuperAdminPageBody>
          <div className="flex items-center justify-center h-64">
            <div className="text-muted-foreground">Loading...</div>
          </div>
        </SuperAdminPageBody>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout
      title="Admins Manager"
      description="Customer accounts — view plans, status, and chatbots"
    >
      <SuperAdminPageBody>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base sm:text-sm font-semibold tracking-tight">
            All Admins ({total})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search admins..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1); // Reset to first page on search
              }}
              className="pl-10"
            />
          </div>
        </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-center p-3 text-xs font-semibold text-muted-foreground w-12">#</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Name</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Email</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Plan</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Member Since</th>
                    <th className="text-left p-3 text-xs font-semibold text-muted-foreground">Ends</th>
                    <th className="text-right p-3 text-xs font-semibold text-muted-foreground w-16">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-muted-foreground">
                        No admins found
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => {
                      const subscriptionEnds = user.subscription?.currentPeriodEnd 
                        ? new Date(user.subscription.currentPeriodEnd)
                        : null;
                      const isExpiringSoon = subscriptionEnds && subscriptionEnds.getTime() < Date.now() + 7 * 24 * 60 * 60 * 1000;

                      return (
                        <tr key={user.id} className="border-b hover:bg-muted/50 transition-colors">
                          <td className="p-3">
                            <div className="mx-auto w-8 h-8 rounded-full bg-brand-blue/10 flex items-center justify-center text-brand-blue font-semibold text-xs">
                              {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-xs">
                              {user.name || user.email}
                            </span>
                            {user.isSuspended && (
                              <Badge variant="destructive" className="ml-2 text-[10px] px-1.5 py-0">SUSPENDED</Badge>
                            )}
                          </td>
                          <td className="p-3">
                            <span className="text-xs text-muted-foreground">{user.email}</span>
                          </td>
                          <td className="p-3">
                            <Badge variant="outline" className="font-medium">
                              {user.subscription?.plan || "FREE"}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <Badge
                              variant="outline"
                              className={
                                (user.subscription?.status || "ACTIVE") === "ACTIVE"
                                  ? "border-transparent bg-green-200 text-green-800 font-medium"
                                  : "font-medium"
                              }
                            >
                              {user.subscription?.status || "ACTIVE"}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <span className="text-xs font-semibold">
                              {new Date(user.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-3">
                            {subscriptionEnds ? (
                              <div className="flex flex-col">
                                <span className={`text-xs font-semibold ${isExpiringSoon ? 'text-yellow-600' : ''}`}>
                                  {subscriptionEnds.toLocaleDateString()}
                                </span>
                                {isExpiringSoon && (
                                  <span className="text-[11px] text-yellow-600">Expiring soon</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleViewDetails(user.id)}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleToggleSuspend(user)}
                                >
                                  <Shield className="mr-2 h-4 w-4" />
                                  {user.isSuspended ? "Unsuspend" : "Suspend"}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete Admin
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile list view */}
            <div className="lg:hidden divide-y">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No admins found
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const subscriptionEnds = user.subscription?.currentPeriodEnd 
                    ? new Date(user.subscription.currentPeriodEnd)
                    : null;
                  const isExpiringSoon = subscriptionEnds && subscriptionEnds.getTime() < Date.now() + 7 * 24 * 60 * 60 * 1000;

                  return (
                    <div key={user.id} className="py-4 space-y-3">
                        {/* Icon + Name row */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center text-brand-blue font-semibold text-sm flex-shrink-0">
                            {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-xs">
                              {user.name || user.email}
                            </p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="flex-shrink-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleViewDetails(user.id)}>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleSuspend(user)}>
                                <Shield className="mr-2 h-4 w-4" />
                                {user.isSuspended ? "Unsuspend" : "Suspend"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteUser(user.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        {/* Badges */}
                        {user.isSuspended && (
                          <Badge variant="destructive">SUSPENDED</Badge>
                        )}

                        {/* Plan + Status + Info Grid */}
                        <div className="grid grid-cols-2 gap-3 pt-2 border-t text-[11px]">
                          <div>
                            <p className="text-muted-foreground mb-0.5">Email</p>
                            <p className="font-semibold truncate">{user.email}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground mb-0.5">Plan</p>
                            <p className="font-semibold">
                              {user.subscription?.plan || "FREE"}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground mb-0.5">Status</p>
                            <Badge
                              variant="outline"
                              className={
                                (user.subscription?.status || "ACTIVE") === "ACTIVE"
                                  ? "border-transparent bg-green-200 text-green-800 font-medium"
                                  : "font-medium"
                              }
                            >
                              {user.subscription?.status || "ACTIVE"}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-muted-foreground mb-0.5">Member Since</p>
                            <p className="font-semibold">
                              {new Date(user.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          {subscriptionEnds && (
                            <div>
                              <p className="text-muted-foreground mb-0.5">Subscription Ends</p>
                              <p className={`font-semibold ${isExpiringSoon ? 'text-yellow-600' : ''}`}>
                                {subscriptionEnds.toLocaleDateString()}
                              </p>
                              {isExpiringSoon && (
                                <p className="text-yellow-600 text-[10px]">Expiring soon</p>
                              )}
                            </div>
                          )}
                        </div>
                    </div>
                  );
                })
              )}
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t">
                <div className="text-[11px] sm:text-xs text-muted-foreground">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} users
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="h-8 px-2 sm:px-3"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-1" />
                    <span className="hidden sm:inline">Previous</span>
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, typeof window !== 'undefined' && window.innerWidth < 640 ? 3 : 7) }, (_, i) => {
                      let pageNum;
                      const maxPages = typeof window !== 'undefined' && window.innerWidth < 640 ? 3 : 7;
                      if (totalPages <= maxPages) {
                        pageNum = i + 1;
                      } else if (page <= Math.floor(maxPages / 2) + 1) {
                        pageNum = i + 1;
                      } else if (page >= totalPages - Math.floor(maxPages / 2)) {
                        pageNum = totalPages - maxPages + 1 + i;
                      } else {
                        pageNum = page - Math.floor(maxPages / 2) + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPage(pageNum)}
                          className="min-w-[32px] sm:min-w-[40px] h-8 px-2 text-xs sm:text-sm"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                    className="h-8 px-2 sm:px-3"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:ml-1" />
                  </Button>
                </div>
              </div>
            )}

        {/* User Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto">

            {loadingDetails ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-muted-foreground">Loading details...</div>
              </div>
            ) : selectedUser ? (
              <div className="space-y-4 mt-4">
                <h2 className="text-base sm:text-sm font-semibold tracking-tight">Admin Details</h2>
                {/* User Info */}
                <Card className="rounded-md">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                      <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Admin Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Name</label>
                        <p className="text-xs font-semibold">{selectedUser.name || "Not set"}</p>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Email</label>
                        <p className="text-xs font-semibold">{selectedUser.email}</p>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Role</label>
                        <div className="mt-1">
                          <Badge variant="outline">Admin</Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Member Since</label>
                        <p className="text-xs">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="border-t sm:border-t sm:col-span-2 pt-3 sm:pt-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Plan</label>
                            <div className="mt-1">
                              <Badge variant="outline" className="font-medium">
                                {selectedUser.subscription?.plan || "FREE"}
                              </Badge>
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground">Status</label>
                            <div className="mt-1">
                              <Badge
                                variant="outline"
                                className={
                                  (selectedUser.subscription?.status || "ACTIVE") === "ACTIVE"
                                    ? "border-transparent bg-green-200 text-green-800 font-medium"
                                    : "font-medium"
                                }
                              >
                                {selectedUser.subscription?.status || "ACTIVE"}
                              </Badge>
                            </div>
                          </div>
                          {selectedUser.subscription?.currentPeriodStart && (
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Period Start</label>
                              <p className="text-xs">
                                {new Date(selectedUser.subscription.currentPeriodStart).toLocaleDateString()}
                              </p>
                            </div>
                          )}
                          {selectedUser.subscription?.currentPeriodEnd && (
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Period End</label>
                              <p className="text-xs">
                                {new Date(selectedUser.subscription.currentPeriodEnd).toLocaleDateString()}
                              </p>
                            </div>
                          )}
                          {selectedUser.subscription?.stripeCustomerId && (
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Stripe Customer ID</label>
                              <p className="text-xs font-mono break-all">
                                {selectedUser.subscription.stripeCustomerId}
                              </p>
                            </div>
                          )}
                          {selectedUser.subscription?.stripeSubscriptionId && (
                            <div>
                              <label className="text-xs font-medium text-muted-foreground">Stripe Subscription ID</label>
                              <p className="text-xs font-mono break-all">
                                {selectedUser.subscription.stripeSubscriptionId}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Statistics */}
                <Card className="rounded-md">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                      <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                      <div className="text-center p-2 sm:p-4 border rounded-md">
                        <Bot className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-blue-500" />
                        <div className="text-lg sm:text-xl font-bold">{selectedUser._count?.chatbots || 0}</div>
                        <div className="text-[11px] sm:text-xs text-muted-foreground">Chatbots</div>
                      </div>
                      <div className="text-center p-2 sm:p-4 border rounded-md">
                        <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-green-500" />
                        <div className="text-lg sm:text-xl font-bold">{selectedUser._count?.conversations || 0}</div>
                        <div className="text-[11px] sm:text-xs text-muted-foreground">Conversations</div>
                      </div>
                      <div className="text-center p-2 sm:p-4 border rounded-md">
                        <UserCheck className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-primary" />
                        <div className="text-lg sm:text-xl font-bold">{selectedUser._count?.leads || 0}</div>
                        <div className="text-[11px] sm:text-xs text-muted-foreground">Leads</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Chatbots List */}
                {selectedUser.chatbots && selectedUser.chatbots.length > 0 && (
                  <Card className="rounded-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Chatbots ({selectedUser.chatbots.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.chatbots.map((chatbot) => (
                          <div
                            key={chatbot.id}
                            className="flex items-center justify-between p-3 border rounded-md"
                          >
                            <div>
                              <p className="font-semibold">{chatbot.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                Created: {new Date(chatbot.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className={
                                chatbot.isActive
                                  ? "border-transparent bg-green-200 text-green-800 font-medium"
                                  : ""
                              }
                            >
                              {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Recent Conversations */}
                {selectedUser.conversations && selectedUser.conversations.length > 0 && (
                  <Card className="rounded-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Recent Conversations ({selectedUser.conversations.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.conversations.map((conversation) => (
                          <div
                            key={conversation.id}
                            className="flex items-center justify-between p-3 border rounded-md"
                          >
                            <div>
                              <p className="text-xs font-semibold">Conversation #{conversation.id.slice(0, 8)}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {conversation._count.messages} messages • {new Date(conversation.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant="outline">{conversation.status}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Recent Leads */}
                {selectedUser.leads && selectedUser.leads.length > 0 && (
                  <Card className="rounded-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Recent Leads ({selectedUser.leads.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.leads.map((lead) => (
                          <div
                            key={lead.id}
                            className="flex items-center justify-between p-3 border rounded-md"
                          >
                            <div>
                              <p className="text-xs font-semibold">Lead #{lead.id.slice(0, 8)}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {new Date(lead.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant="outline">{lead.status}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}




