// Shared helpers for the studio calendar, team and availability pages.
// Dates are shop-local ISO dates ("2026-12-19"); times are "HH:MM".
// Weeks start on Monday; formatting follows de-DE in Europe/Berlin.

import { ApiError } from "@/lib/api";
import type { BookingStatus, DayKey } from "@/lib/api";

export const TIME_ZONE = "Europe/Berlin";

export const DAYS: { key: DayKey; short: string; long: string }[] = [
  { key: "mon", short: "Mon", long: "Monday" },
  { key: "tue", short: "Tue", long: "Tuesday" },
  { key: "wed", short: "Wed", long: "Wednesday" },
  { key: "thu", short: "Thu", long: "Thursday" },
  { key: "fri", short: "Fri", long: "Friday" },
  { key: "sat", short: "Sat", long: "Saturday" },
  { key: "sun", short: "Sun", long: "Sunday" },
];

/** Skill categories the backend knows (model.Categories). */
export const CATEGORIES = ["Hair", "Nails", "Skin", "Massage", "Brows"] as const;

/** 06:00–22:00 in half hours, like the prototype's time pickers. */
export const TIMES: string[] = Array.from({ length: 33 }, (_, i) => {
  const h = 6 + Math.floor(i / 2);
  return `${String(h).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
});

/** Today's date in the shop's time zone. */
export function todayIn(timeZone: string = TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Minutes since midnight now, in the shop's time zone. */
export function nowMinutesIn(timeZone: string = TIME_ZONE): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

function toUtc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(iso: string): number {
  return (toUtc(iso).getUTCDay() + 6) % 7;
}

export function dayKeyOf(iso: string): DayKey {
  return DAYS[weekdayIndex(iso)].key;
}

export function startOfWeek(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

function fmt(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", ...options }).format(toUtc(iso));
}

/** "Saturday 19 December 2026" (English UI, day-month order). */
export function formatDayFull(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toUtc(iso));
}

/** "19.12.2026" */
export function formatDayShort(iso: string): string {
  return fmt(iso, { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** "Sat 19 Dec" */
export function formatDayMedium(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(toUtc(iso));
}

export function dayOfMonth(iso: string): number {
  return toUtc(iso).getUTCDate();
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function fromMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmed: "Confirmed",
  "checked-in": "Checked in",
  "in-service": "In service",
  completed: "Completed",
  cancelled: "Cancelled",
  "no-show": "No-show",
};

export function statusLabel(status: string): string {
  return STATUS_LABEL[status as BookingStatus] ?? status;
}

/** Still taking the staff member's time. */
export function isOpenStatus(status: string): boolean {
  return status !== "cancelled" && status !== "no-show";
}

export const NEXT_ACTION: Partial<Record<BookingStatus, string>> = {
  confirmed: "Check in",
  "checked-in": "Start service",
  "in-service": "Complete",
};

/** A user-facing message for any thrown error. 409s carry the server's own reason. */
export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    if (err.status === 409) return err.message;
    if (err.fields && Object.keys(err.fields).length) {
      return Object.entries(err.fields)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(" · ");
    }
    if (err.status === 401) return "Your session has expired. Please sign in again.";
    if (err.status === 403) return "You don't have access to this shop.";
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** Build and download a CSV file in the browser (comma separated, UTF-8 with BOM for Excel). */
export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = "\uFEFF" + rows.map((r) => r.map(escape).join(",")).join("\r\n");
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Compact week summary, e.g. "Mon–Fri 09:00–18:00 · Sat 10:00–16:00 · Sun Closed". */
export function hoursSummary(hours: { day: string; starts: string; ends: string }[]): string {
  const spans = DAYS.map((d) => {
    const h = hours.find((x) => x.day === d.key);
    return { label: d.short, v: h ? `${h.starts}–${h.ends}` : "Closed" };
  });
  const runs: { from: string; to: string; v: string }[] = [];
  for (const x of spans) {
    const last = runs[runs.length - 1];
    if (last && last.v === x.v) last.to = x.label;
    else runs.push({ from: x.label, to: x.label, v: x.v });
  }
  return runs.map((r) => `${r.from === r.to ? r.from : `${r.from}–${r.to}`} ${r.v}`).join(" · ");
}
