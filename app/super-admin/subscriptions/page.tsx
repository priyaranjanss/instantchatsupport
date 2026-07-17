"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout from "@/components/super-admin-layout";
import { isSuperAdmin } from "@/lib/roles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  CreditCard, 
  Search, 
  Edit, 
  Calendar,
  DollarSign,
  User,
  CheckCircle,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Subscription {
  id: string;
  userId: string;
  plan: string;
  status: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  user: {
    email: string;
    name: string | null;
  };
}

export default function SubscriptionsManagerPage() {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  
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

    fetchSubscriptions();
  }, [router, page, searchTerm, filterStatus]);

  const fetchSubscriptions = async () => {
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
      if (filterStatus && filterStatus !== "all") {
        params.append("status", filterStatus);
      }
      
      const response = await fetch(`/api/super-admin/subscriptions?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSubscriptions(data.subscriptions || []);
        setTotal(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlan = async (subscriptionId: string, newPlan: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/subscriptions/${subscriptionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: newPlan }),
      });

      if (response.ok) {
        setSubscriptions(
          subscriptions.map((s) =>
            s.id === subscriptionId ? { ...s, plan: newPlan } : s
          )
        );
        alert("Subscription plan updated successfully!");
      } else {
        alert("Failed to update subscription plan");
      }
    } catch (error) {
      console.error("Error updating subscription:", error);
      alert("Error updating subscription");
    }
  };

  const handleUpdateStatus = async (subscriptionId: string, newStatus: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/subscriptions/${subscriptionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        setSubscriptions(
          subscriptions.map((s) =>
            s.id === subscriptionId ? { ...s, status: newStatus } : s
          )
        );
        alert("Subscription status updated successfully!");
      } else {
        alert("Failed to update subscription status");
      }
    } catch (error) {
      console.error("Error updating subscription:", error);
      alert("Error updating subscription");
    }
  };

  // Search and filtering is now handled on backend, no need for client-side filtering
  const filteredSubscriptions = subscriptions;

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
          <Badge className="bg-red-500 gap-1">
            <XCircle className="h-3 w-3" />
            Past Due (Payment Failed)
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

  const getPlanBadgeColor = (plan: string) => {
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

  const getPlanPrice = (plan: string) => {
    switch (plan) {
      case "ENTERPRISE":
        return 199;
      case "PROFESSIONAL":
        return 79;
      case "STARTER":
        return 29;
      default:
        return 0;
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Subscription Management
            </h1>
            <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
              Manage all user subscriptions and plans
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
              <CardTitle className="text-lg sm:text-xl">All Subscriptions ({total})</CardTitle>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative w-full sm:w-48 md:w-64">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search subscriptions..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1); // Reset to first page on search
                    }}
                    className="pl-10 text-sm"
                  />
                </div>
                <Select 
                  value={filterStatus} 
                  onValueChange={(value) => {
                    setFilterStatus(value);
                    setPage(1); // Reset to first page on filter change
                  }}
                >
                  <SelectTrigger className="w-full sm:w-36 text-sm">
                    <SelectValue placeholder="Filter status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="TRIALING">Trialing</SelectItem>
                    <SelectItem value="CANCELED">Canceled</SelectItem>
                    <SelectItem value="PAST_DUE">Past Due</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {filteredSubscriptions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No subscriptions found
                </div>
              ) : (
                filteredSubscriptions.map((subscription) => (
                  <div
                    key={subscription.id}
                    className="p-3 sm:p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shrink-0">
                          <User className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                            <p className="font-semibold text-sm sm:text-base">
                              {subscription.user.name || "No name"}
                            </p>
                            {getStatusBadge(subscription.status)}
                            <Badge
                              className={`${getPlanBadgeColor(
                                subscription.plan
                              )} text-white text-xs`}
                            >
                              {subscription.plan}
                            </Badge>
                          </div>
                          <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3 truncate">
                            {subscription.user.email}
                          </p>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-xs sm:text-sm">
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                              <span className="font-semibold">
                                ${getPlanPrice(subscription.plan)}/month
                              </span>
                            </div>
                            {subscription.currentPeriodEnd && (
                              <div className="flex items-center gap-2">
                                <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">
                                  Expires:{" "}
                                  {new Date(
                                    subscription.currentPeriodEnd
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                            {subscription.stripeCustomerId && (
                              <div className="hidden md:block text-xs text-muted-foreground">
                                Stripe: {subscription.stripeCustomerId.slice(0, 20)}...
                              </div>
                            )}
                            {subscription.status === "PAST_DUE" && (
                              <div className="text-xs text-red-600 font-semibold">
                                ⚠️ Payment failed - Action required
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto sm:shrink-0">
                        <Select
                          value={subscription.plan}
                          onValueChange={(value) =>
                            handleUpdatePlan(subscription.id, value)
                          }
                        >
                          <SelectTrigger className="w-full sm:w-36 text-xs sm:text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="FREE">Free</SelectItem>
                            <SelectItem value="STARTER">Starter</SelectItem>
                            <SelectItem value="PROFESSIONAL">Professional</SelectItem>
                            <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                          value={subscription.status}
                          onValueChange={(value) =>
                            handleUpdateStatus(subscription.id, value)
                          }
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ACTIVE">Active</SelectItem>
                            <SelectItem value="TRIALING">Trialing</SelectItem>
                            <SelectItem value="CANCELED">Canceled</SelectItem>
                            <SelectItem value="PAST_DUE">Past Due</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                <div className="text-xs sm:text-sm text-muted-foreground">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} subscriptions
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
                    {Array.from({ length: Math.min(totalPages, window.innerWidth < 640 ? 3 : 7) }, (_, i) => {
                      let pageNum;
                      const maxPages = window.innerWidth < 640 ? 3 : 7;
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
      </div>
    </SuperAdminLayout>
  );
}

