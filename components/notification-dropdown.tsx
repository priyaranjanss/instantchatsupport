"use client";

import { useState, useEffect, useRef } from "react";
import { useLiveEvents } from "@/hooks/use-live-events";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { VISITOR_TICKET_TITLE } from "@/lib/notification-titles";
import { loadVisitorTicket } from "@/lib/visitor-ticket-cache";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  leadId?: string;
  conversationId?: string;
  ticketId?: string;
  chatbotId?: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationDropdown({
  triggerClassName,
  tone = "light",
}: {
  triggerClassName?: string;
  /** Background the trigger sits on; sets the badge's outline colour. */
  tone?: "light" | "dark";
} = {}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const isOpenRef = useRef(false);
  isOpenRef.current = isOpen;
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");

      if (res.ok) {
        const data = await res.json();
        const rows = Array.isArray(data) ? data : [];
        setNotifications(rows);
        setUnreadCount(rows.filter((n: Notification) => !n.isRead).length);
        rows.forEach((notification: Notification) => {
          if (notification.chatbotId && notification.ticketId) {
            router.prefetch(`/dashboard/chatbots/${notification.chatbotId}/tickets/${notification.ticketId}`);
            loadVisitorTicket(notification.chatbotId, notification.ticketId);
          }
        });
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  // Live badge: the server pushes the unread count as soon as it changes.
  const live = useLiveEvents(null, {
    onNotifications: (unread) => {
      setUnreadCount(unread);
      if (isOpenRef.current) fetchNotifications();
    },
  });
  const liveRef = useRef(false);
  liveRef.current = live;

  // Fetch unread count (for badge) with AbortController
  const fetchUnreadCount = async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/notifications/unread-count", {
        signal,
      });

      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.count);
      }
    } catch (error: any) {
      // Ignore AbortError (normal during page navigation)
      if (error.name !== 'AbortError') {
        console.error("Failed to fetch unread count:", error);
      }
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notificationId }),
      });

      // Update local state
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      setLoading(true);
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ markAllAsRead: true }),
      });

      // Update local state
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    } finally {
      setLoading(false);
    }
  };

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications?id=${notificationId}`, {
        method: "DELETE",
      });

      // Update local state
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  };

  // Handle notification click
  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);

    // Navigate based on notification type
    if (notification.ticketId && notification.chatbotId && notification.title === VISITOR_TICKET_TITLE) {
      router.push(`/dashboard/chatbots/${notification.chatbotId}/tickets/${notification.ticketId}`);
    } else if (notification.ticketId && notification.title === VISITOR_TICKET_TITLE) {
      router.push(`/dashboard/chatbot-tickets?id=${encodeURIComponent(notification.ticketId)}`);
    } else if (notification.ticketId) {
      router.push(`/dashboard/tickets?id=${notification.ticketId}`);
    } else if (notification.leadId) {
      router.push(`/dashboard/leads?id=${notification.leadId}`);
    } else if (notification.conversationId) {
      router.push(`/dashboard/conversations?id=${notification.conversationId}`);
    }

    setIsOpen(false);
  };

  // Format time ago
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  // Poll for new notifications with Page Visibility API optimization
  useEffect(() => {
    // AbortController for cleanup
    const abortController = new AbortController();
    let interval: NodeJS.Timeout | null = null;

    // Initial fetch
    fetchUnreadCount(abortController.signal);

    // Page Visibility API - only poll when page is visible
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Clear interval when page is hidden
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
      } else {
        // When page becomes visible, check immediately and start interval
        fetchUnreadCount(abortController.signal);
        if (!interval) {
          interval = setInterval(() => {
            if (!document.hidden && !liveRef.current) {
              fetchUnreadCount(abortController.signal);
            }
          }, 10000);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Fallback polling while the live stream is not connected.
    interval = setInterval(() => {
      if (!document.hidden && !liveRef.current) {
        fetchUnreadCount(abortController.signal);
      }
    }, 10000);

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      abortController.abort(); // Cancel all pending requests
    };
  }, []);

  return (
    <DropdownMenu
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) return;
        setListLoading(true);
        fetchNotifications().finally(() => setListLoading(false));
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className={triggerClassName ? `relative ${triggerClassName}` : "relative"}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className={cn(
                "absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold tabular-nums leading-none text-white ring-2",
                tone === "dark" ? "ring-navy" : "ring-white"
              )}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">
            Notifications
            {unreadCount > 0 ? <span className="ml-1.5 text-xs font-normal text-muted-foreground">{unreadCount} unread</span> : null}
          </p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={loading}
              className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
            >
              Mark all read
            </button>
          )}
        </div>

        {listLoading && notifications.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">Loading notifications…</div>
        ) : notifications.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">You are all caught up.</div>
        ) : (
          <ul className="max-h-[420px] divide-y divide-border overflow-y-auto">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className="group flex cursor-pointer gap-3 px-4 py-3 hover:bg-muted/50"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? "bg-transparent" : "bg-primary"}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm ${notification.isRead ? "" : "font-medium"}`}>{notification.title}</p>
                    <button
                      type="button"
                      aria-label="Delete notification"
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteNotification(notification.id);
                      }}
                      className="invisible grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted group-hover:visible"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{notification.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground/80">{formatTimeAgo(notification.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
