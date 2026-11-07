import type { NotificationType, Prisma, TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/roles";

/**
 * Platform support tickets: customers (ADMIN role) ask the platform team
 * (SUPER_ADMIN) for help. Not to be confused with ChatbotTicket, which
 * website visitors open with a customer's chatbot.
 */

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_RESPONSE", "RESOLVED", "CLOSED"] as const;
export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const TICKET_CATEGORIES = ["TECHNICAL", "BILLING", "FEATURE_REQUEST", "BUG_REPORT", "GENERAL", "OTHER"] as const;

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING_RESPONSE: "Waiting on you",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const MAX_TITLE_LENGTH = 200;
export const MAX_BODY_LENGTH = 10_000;

export function pickEnum<T extends string>(values: readonly T[], value: unknown): T | undefined {
  return typeof value === "string" && (values as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export const USER_SUMMARY = { select: { id: true, name: true, email: true } } as const;

/** Timestamps that go with a status change. */
export function statusTimestamps(status: TicketStatus): Prisma.TicketUpdateInput {
  const now = new Date();
  if (status === "RESOLVED") return { status, resolvedAt: now, closedAt: null };
  if (status === "CLOSED") return { status, closedAt: now };
  return { status, resolvedAt: null, closedAt: null };
}

/** In-app notification for every platform administrator (best effort). */
export async function notifySuperAdmins(
  type: NotificationType,
  title: string,
  message: string,
  ticketId: string,
  exceptUserId?: string
) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: ROLES.SUPER_ADMIN, isSuspended: false, ...(exceptUserId ? { id: { not: exceptUserId } } : {}) },
      select: { id: true },
    });
    if (admins.length === 0) return;
    await prisma.notification.createMany({
      data: admins.map((admin) => ({ userId: admin.id, type, title, message, ticketId })),
    });
  } catch (error) {
    console.error("Failed to notify administrators about ticket:", error);
  }
}

/** In-app notification for one user (best effort). */
export async function notifyUser(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  ticketId: string
) {
  try {
    await prisma.notification.create({ data: { userId, type, title, message, ticketId } });
  } catch (error) {
    console.error("Failed to notify user about ticket:", error);
  }
}

export function preview(text: string, length = 140) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat;
}
