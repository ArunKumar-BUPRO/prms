import type { ReleaseStatus, Role } from "@/generated/prisma/enums";

export const STATUS_CONFIG: Record<
  ReleaseStatus,
  { label: string; badgeClass: string; description: string }
> = {
  DRAFT: {
    label: "Draft",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    description: "In editorial preparation. Editable by content staff.",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    description: "Submitted for review by the Public Relations Approver.",
  },
  RETURNED: {
    label: "Returned",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    description: "Returned with remarks for revision and resubmission.",
  },
  APPROVED: {
    label: "Approved",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    description: "Cleared by approver and ready for official publication.",
  },
  PUBLISHED: {
    label: "Published",
    badgeClass: "bg-[#0F172A] text-white border-[#0F172A]",
    description: "Officially released and archived in the media room.",
  },
};

export const ROLE_CONFIG: Record<
  Role,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  ADMIN: {
    label: "Administrator",
    shortLabel: "ADMIN",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  APPROVER: {
    label: "Approving Authority",
    shortLabel: "APPROVER",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
  },
  CONTENT_STAFF: {
    label: "Content Staff",
    shortLabel: "CONTENT_STAFF",
    badgeClass: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

export const LANGUAGE_OPTIONS = ["English", "Tamil", "Bilingual"] as const;

export function formatOfficialDate(value: string | Date | undefined | null): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(value: string | Date | undefined | null): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | Date | undefined | null): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatShortDate(date);
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

export function toDateInputValue(value: string | Date | undefined | null): string {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}
