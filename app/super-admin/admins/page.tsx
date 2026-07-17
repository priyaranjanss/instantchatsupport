"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Users, 
  Search, 
  Edit, 
  Trash2, 
  Shield, 
  Mail,
  Calendar,
  MoreVertical,
  Bot,
  MessageCircle,
  UserCheck,
  CreditCard,
  Clock,
  CheckCircle,
  XCircle,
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
  createdAt: string;
  subscription?: {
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

  const getPlanBadgeColor = (plan?: string) => {
    switch (plan) {
      case "ENTERPRISE":
        return "bg-primary";
      case "PROFESSIONAL":
        return "bg-blue-500";
      case "STARTER":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return (
          <Badge className="bg-green-500 gap-1">
            <CheckCircle className="h-3 w-3" />
            Active
          </Badge>
        );
      case "CANCELED":
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" />
            Canceled
          </Badge>
        );
      case "PAST_DUE":
        return (
          <Badge className="bg-yellow-500 gap-1">
            <Clock className="h-3 w-3" />
            Past Due
          </Badge>
        );
      case "TRIALING":
        return (
          <Badge className="bg-blue-500 gap-1">
            <Clock className="h-3 w-3" />
            Trialing
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Admins Manager
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
              Manage platform admins, roles, and permissions
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-lg sm:text-xl">All Admins ({total})</CardTitle>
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
          </CardHeader>
          <CardContent>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Email</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Role</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Subscription</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Status</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Subscription Ends</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Member Since</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-muted-foreground">
                        No admins found
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => {
                      const isSubscriptionActive = user.subscription?.status === "ACTIVE";
                      const subscriptionEnds = user.subscription?.currentPeriodEnd 
                        ? new Date(user.subscription.currentPeriodEnd)
                        : null;
                      const isExpiringSoon = subscriptionEnds && subscriptionEnds.getTime() < Date.now() + 7 * 24 * 60 * 60 * 1000;

                      return (
                        <tr key={user.id} className="border-b hover:bg-muted/50 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-xs shrink-0">
                                {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{user.email}</p>
                                {user.name && (
                                  <p className="text-xs text-muted-foreground">{user.name}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {isSuperAdmin(user.role) ? (
                                <Badge variant="destructive" className="gap-1">
                                  <Shield className="h-3 w-3" />
                                  Super Admin
                                </Badge>
                              ) : (
                                <Badge variant="outline">Admin</Badge>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            {user.subscription ? (
                              <Badge
                                className={`${getPlanBadgeColor(
                                  user.subscription.plan
                                )} text-white`}
                              >
                                {user.subscription.plan}
                              </Badge>
                            ) : (
                              <Badge variant="secondary">No Plan</Badge>
                            )}
                          </td>
                          <td className="p-3">
                            {user.subscription ? (
                              getStatusBadge(user.subscription.status)
                            ) : (
                              <Badge variant="secondary">No Subscription</Badge>
                            )}
                          </td>
                          <td className="p-3">
                            {subscriptionEnds ? (
                              <div className="flex flex-col">
                                <span className={`text-sm font-semibold ${isExpiringSoon ? 'text-yellow-600' : ''}`}>
                                  {subscriptionEnds.toLocaleDateString()}
                                </span>
                                {isExpiringSoon && (
                                  <span className="text-xs text-yellow-600">Expiring soon</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-col">
                              <span className="text-sm font-semibold">
                                {new Date(user.createdAt).toLocaleDateString()}
                              </span>
                              {user.subscription?.createdAt && (
                                <span className="text-xs text-muted-foreground">
                                  Sub: {new Date(user.subscription.createdAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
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

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-3">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No admins found
                </div>
              ) : (
                filteredUsers.map((user) => {
                  const isSubscriptionActive = user.subscription?.status === "ACTIVE";
                  const subscriptionEnds = user.subscription?.currentPeriodEnd 
                    ? new Date(user.subscription.currentPeriodEnd)
                    : null;
                  const isExpiringSoon = subscriptionEnds && subscriptionEnds.getTime() < Date.now() + 7 * 24 * 60 * 60 * 1000;

                  return (
                    <Card key={user.id} className="p-4">
                      <div className="space-y-3">
                        {/* User Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                              {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate">{user.email}</p>
                              {user.name && (
                                <p className="text-xs text-muted-foreground truncate">{user.name}</p>
                              )}
                            </div>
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
                        <div className="flex flex-wrap gap-2">
                          {isSuperAdmin(user.role) ? (
                            <Badge variant="destructive" className="gap-1">
                              <Shield className="h-3 w-3" />
                              Super Admin
                            </Badge>
                          ) : (
                            <Badge variant="outline">Admin</Badge>
                          )}
                          
                          {user.subscription ? (
                            <Badge
                              className={`${getPlanBadgeColor(user.subscription.plan)} text-white`}
                            >
                              {user.subscription.plan}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">No Plan</Badge>
                          )}

                          {user.subscription ? (
                            getStatusBadge(user.subscription.status)
                          ) : (
                            <Badge variant="secondary">No Subscription</Badge>
                          )}
                        </div>

                        {/* Info Grid */}
                        <div className="grid grid-cols-2 gap-3 pt-2 border-t text-xs">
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
                    </Card>
                  );
                })
              )}
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                <div className="text-xs sm:text-sm text-muted-foreground">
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
          </CardContent>
        </Card>

        {/* User Details Dialog */}
        <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
          <DialogContent className="w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl">Admin Details</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Complete information about the selected admin
              </DialogDescription>
            </DialogHeader>

            {loadingDetails ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-muted-foreground">Loading details...</div>
              </div>
            ) : selectedUser ? (
              <div className="space-y-6 mt-4">
                {/* User Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <User className="h-4 w-4 sm:h-5 sm:w-5" />
                      Admin Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Name</label>
                        <p className="text-sm font-semibold">{selectedUser.name || "Not set"}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Email</label>
                        <p className="text-sm font-semibold">{selectedUser.email}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Role</label>
                        <div className="mt-1">
                          {isSuperAdmin(selectedUser.role) ? (
                            <Badge variant="destructive" className="gap-1">
                              <Shield className="h-3 w-3" />
                              Super Admin
                            </Badge>
                          ) : (
                            <Badge variant="outline">Admin</Badge>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Member Since</label>
                        <p className="text-sm">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Statistics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
                      Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                      <div className="text-center p-2 sm:p-4 border rounded-lg">
                        <Bot className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-blue-500" />
                        <div className="text-lg sm:text-2xl font-bold">{selectedUser._count?.chatbots || 0}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">Chatbots</div>
                      </div>
                      <div className="text-center p-2 sm:p-4 border rounded-lg">
                        <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-green-500" />
                        <div className="text-lg sm:text-2xl font-bold">{selectedUser._count?.conversations || 0}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">Conversations</div>
                      </div>
                      <div className="text-center p-2 sm:p-4 border rounded-lg">
                        <UserCheck className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-1 sm:mb-2 text-primary" />
                        <div className="text-lg sm:text-2xl font-bold">{selectedUser._count?.leads || 0}</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">Leads</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Subscription Details */}
                {selectedUser.subscription && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
                        Subscription Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Plan</label>
                          <div className="mt-1">
                            <Badge
                              className={`${getPlanBadgeColor(
                                selectedUser.subscription.plan
                              )} text-white`}
                            >
                              {selectedUser.subscription.plan}
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Status</label>
                          <div className="mt-1">
                            {getStatusBadge(selectedUser.subscription.status)}
                          </div>
                        </div>
                        {selectedUser.subscription.currentPeriodStart && (
                          <div>
                            <label className="text-sm font-medium text-muted-foreground">Period Start</label>
                            <p className="text-sm">
                              {new Date(selectedUser.subscription.currentPeriodStart).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                        {selectedUser.subscription.currentPeriodEnd && (
                          <div>
                            <label className="text-sm font-medium text-muted-foreground">Period End</label>
                            <p className="text-sm">
                              {new Date(selectedUser.subscription.currentPeriodEnd).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                        {selectedUser.subscription.stripeCustomerId && (
                          <div>
                            <label className="text-sm font-medium text-muted-foreground">Stripe Customer ID</label>
                            <p className="text-sm font-mono text-xs break-all">
                              {selectedUser.subscription.stripeCustomerId}
                            </p>
                          </div>
                        )}
                        {selectedUser.subscription.stripeSubscriptionId && (
                          <div>
                            <label className="text-sm font-medium text-muted-foreground">Stripe Subscription ID</label>
                            <p className="text-sm font-mono text-xs break-all">
                              {selectedUser.subscription.stripeSubscriptionId}
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Chatbots List */}
                {selectedUser.chatbots && selectedUser.chatbots.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <Bot className="h-4 w-4 sm:h-5 sm:w-5" />
                        Chatbots ({selectedUser.chatbots.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.chatbots.map((chatbot) => (
                          <div
                            key={chatbot.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div>
                              <p className="font-semibold">{chatbot.name}</p>
                              <p className="text-xs text-muted-foreground">
                                Created: {new Date(chatbot.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant={chatbot.isActive ? "default" : "secondary"}>
                              {chatbot.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Recent Conversations */}
                {selectedUser.conversations && selectedUser.conversations.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                        Recent Conversations ({selectedUser.conversations.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.conversations.map((conversation) => (
                          <div
                            key={conversation.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div>
                              <p className="text-sm font-semibold">Conversation #{conversation.id.slice(0, 8)}</p>
                              <p className="text-xs text-muted-foreground">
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
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <UserCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                        Recent Leads ({selectedUser.leads.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedUser.leads.map((lead) => (
                          <div
                            key={lead.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div>
                              <p className="text-sm font-semibold">Lead #{lead.id.slice(0, 8)}</p>
                              <p className="text-xs text-muted-foreground">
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
      </div>
    </SuperAdminLayout>
  );
}

