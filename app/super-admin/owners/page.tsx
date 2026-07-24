"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Search,
  Trash2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isSuperAdmin } from "@/lib/roles";

interface Owner {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
}

export default function OwnersPage() {
  const router = useRouter();
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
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
        setCurrentUserId(payload.userId || null);
      } catch {
        router.push("/login");
        return;
      }
    } else {
      router.push("/login");
      return;
    }

    fetchOwners();
  }, [router, page, searchTerm]);

  const fetchOwners = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        role: "SUPER_ADMIN",
      });
      if (searchTerm) params.append("search", searchTerm);

      const response = await fetch(`/api/super-admin/admins?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setOwners(data.users || []);
        setTotal(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching owners:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOwner = async (owner: Owner) => {
    if (owner.id === currentUserId) {
      alert("You cannot delete your own account.");
      return;
    }
    if (total <= 1) {
      alert("Cannot delete the last super admin.");
      return;
    }
    if (!confirm(`Are you sure you want to delete super admin ${owner.email}?`)) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/super-admin/admins/${owner.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setOwners(owners.filter((o) => o.id !== owner.id));
        setTotal((t) => Math.max(0, t - 1));
        alert("Super admin deleted successfully!");
      } else {
        const data = await response.json();
        alert(data.error || "Failed to delete super admin");
      }
    } catch (error) {
      console.error("Error deleting owner:", error);
      alert("Error deleting super admin");
    }
  };

  if (loading) {
    return (
      <SuperAdminLayout
        title="Super Admins Manager"
        description="Platform Super Admins who operate the SaaS â€” not customer accounts"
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
      title="Super Admins Manager"
      description="Platform Super Admins who operate the SaaS â€” not customer accounts"
    >
      <SuperAdminPageBody className="space-y-4 sm:space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-lg sm:text-xl">All Super Admins ({total})</CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search super admins..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Email</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Role</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Member Since</th>
                    <th className="text-left p-3 text-sm font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {owners.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-muted-foreground">
                        No super admins found
                      </td>
                    </tr>
                  ) : (
                    owners.map((owner) => {
                      const isYou = owner.id === currentUserId;
                      return (
                        <tr key={owner.id} className="border-b hover:bg-muted/50 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-xs shrink-0">
                                {owner.name?.[0]?.toUpperCase() || owner.email[0].toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">
                                  {owner.email}
                                  {isYou && (
                                    <span className="ml-2 text-[10px] font-medium uppercase tracking-wide text-brand-blue">
                                      You
                                    </span>
                                  )}
                                </p>
                                {owner.name && (
                                  <p className="text-xs text-muted-foreground">{owner.name}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge variant="destructive" className="gap-1">
                              <Shield className="h-3 w-3" />
                              Super Admin
                            </Badge>
                          </td>
                          <td className="p-3">
                            <span className="text-sm font-semibold">
                              {new Date(owner.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-3">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" disabled={isYou}>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleDeleteOwner(owner)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Super Admin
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

            <div className="lg:hidden space-y-3">
              {owners.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No super admins found
                </div>
              ) : (
                owners.map((owner) => {
                  const isYou = owner.id === currentUserId;
                  return (
                    <Card key={owner.id} className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                              {owner.name?.[0]?.toUpperCase() || owner.email[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate">
                                {owner.email}
                                {isYou && (
                                  <span className="ml-2 text-[10px] text-brand-blue">You</span>
                                )}
                              </p>
                              {owner.name && (
                                <p className="text-xs text-muted-foreground truncate">{owner.name}</p>
                              )}
                            </div>
                          </div>
                          {!isYou && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="flex-shrink-0">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleDeleteOwner(owner)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Super Admin
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Badge variant="destructive" className="gap-1">
                            <Shield className="h-3 w-3" />
                            Super Admin
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 border-t text-xs">
                          <div>
                            <p className="text-muted-foreground mb-0.5">Member Since</p>
                            <p className="font-semibold">
                              {new Date(owner.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
