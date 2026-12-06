/* eslint-disable prettier/prettier */
/**
 * Presentation helpers for the Admin User + Subscription surfaces.
 * Pure formatting only — no business logic, no derived subscription state.
 * The backend is authoritative for status; we never recompute it here.
 */

export const EMPTY = "—";

/*
 * DATES. The server stores times as UTC without a "Z" ("2027-09-04T18:29:59"). JavaScript reads a string
 * like that as LOCAL time, and toISOString() then converts to UTC — which is how a date picked as
 * 04 Sep came back as 03 Sep (the "-1 day" bug). Everything here instead treats the server value as UTC
 * and shows/accepts the calendar date in India (IST), so what you pick is what you see.
 */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Parse a server timestamp. No timezone marker means UTC. */
export function parseServerDate(value?: string | null): Date | null {
  if (!value) return null;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const d = new Date(hasZone || !/T/.test(value) ? value : `${value}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** The IST calendar date (YYYY-MM-DD) of a server timestamp. */
function istDateString(d: Date): string {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function formatDate(value?: string | null): string {
  const d = parseServerDate(value);
  if (!d) return value ? String(value) : EMPTY;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

export function formatDateTime(value?: string | null): string {
  const d = parseServerDate(value);
  if (!d) return value ? String(value) : EMPTY;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

/** For <input type="date"> values; returns "" when there is nothing to show. */
export function toDateInput(value?: string | null): string {
  const d = parseServerDate(value);
  return d ? istDateString(d) : "";
}

/**
 * Date input value -> timestamp the backend accepts (UTC, no zone marker).
 * `edge`: "start" = 00:00 IST, "end" = 23:59:59 IST (use for expiry dates), "noon" = 12:00 IST (default).
 */
export function fromDateInput(value?: string, edge: "start" | "end" | "noon" = "noon"): string | undefined {
  if (!value) return undefined;
  const time = edge === "start" ? "00:00:00" : edge === "end" ? "23:59:59" : "12:00:00";
  const d = new Date(`${value}T${time}+05:30`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 19);
}

export function formatMoney(amount?: number | null, currency = "INR"): string {
  if (amount === null || amount === undefined) return EMPTY;
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  return `${symbol}${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function formatNumber(value?: number | null): string {
  if (value === null || value === undefined) return EMPTY;
  return value.toLocaleString("en-IN");
}

export function titleCase(value?: string | null): string {
  if (!value) return EMPTY;
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const PAYMENT_TYPE_LABELS: Record<string, string> = {
  paytm: "Paytm",
  cash: "Cash / Manual",
  complimentary: "Complimentary",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  success: "Success",
  failed: "Failed",
  refunded: "Refunded",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  pending: "Pending",
  suspended: "Suspended",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const EXPIRY_WINDOW_OPTIONS: { value: string; label: string }[] = [
  { value: "expired", label: "Expired" },
  { value: "today", label: "Expiring Today" },
  { value: "7d", label: "Within 7 Days" },
  { value: "30d", label: "Within 30 Days" },
  { value: "60d", label: "Within 60 Days" },
  { value: "90d", label: "Within 90 Days" },
];

export const BILLING_CYCLE_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
] as const;

export const SUBSCRIPTION_SOURCE_OPTIONS = [
  { value: "manual", label: "Manual" },
  { value: "complimentary", label: "Complimentary" },
] as const;

export function paymentTypeLabel(type?: string | null): string {
  if (!type) return EMPTY;
  return PAYMENT_TYPE_LABELS[type.toLowerCase()] ?? titleCase(type);
}

export function paymentStatusLabel(status?: string | null): string {
  if (!status) return EMPTY;
  return PAYMENT_STATUS_LABELS[status.toLowerCase()] ?? titleCase(status);
}

export function subscriptionStatusLabel(status?: string | null): string {
  if (!status) return EMPTY;
  return SUBSCRIPTION_STATUS_LABELS[status.toLowerCase()] ?? titleCase(status);
}

/** Tailwind classes for a subscription status badge. */
export function subscriptionStatusClass(status?: string | null): string {
  switch ((status ?? "").toLowerCase()) {
    case "active":
      return "bg-success/10 text-success hover:bg-success/10";
    case "pending":
      return "bg-info/10 text-info hover:bg-info/10";
    case "suspended":
      return "bg-warning/10 text-warning hover:bg-warning/10";
    case "cancelled":
    case "expired":
      return "bg-destructive/10 text-destructive hover:bg-destructive/10";
    default:
      return "bg-muted text-muted-foreground hover:bg-muted";
  }
}

export function paymentStatusClass(status?: string | null): string {
  switch ((status ?? "").toLowerCase()) {
    case "success":
      return "bg-success/10 text-success hover:bg-success/10";
    case "pending":
      return "bg-info/10 text-info hover:bg-info/10";
    case "failed":
      return "bg-destructive/10 text-destructive hover:bg-destructive/10";
    case "refunded":
      return "bg-warning/10 text-warning hover:bg-warning/10";
    default:
      return "bg-muted text-muted-foreground hover:bg-muted";
  }
}

export function accountStatusClass(status?: string | null): string {
  switch ((status ?? "").toUpperCase()) {
    case "APPROVED":
      return "bg-success/10 text-success hover:bg-success/10";
    case "PENDING":
      return "bg-info/10 text-info hover:bg-info/10";
    case "SUSPENDED":
    case "DELETED":
      return "bg-destructive/10 text-destructive hover:bg-destructive/10";
    default:
      return "bg-muted text-muted-foreground hover:bg-muted";
  }
}

export function initials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const last = parts[parts.length - 1];
  return (last[0] ?? "?").toUpperCase();
}

/** Reads a backend validation error message without inventing copy. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown; message?: unknown } } })
    ?.response?.data;
  const raw = detail?.detail ?? detail?.message;
  if (typeof raw === "string" && raw.trim()) return raw;
  if (Array.isArray(raw)) {
    const msgs = raw
      .map((r) => (typeof r === "object" && r && "msg" in r ? String((r as { msg: unknown }).msg) : null))
      .filter(Boolean);
    if (msgs.length) return msgs.join(", ");
  }
  return fallback;
}
