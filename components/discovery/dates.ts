// Date helpers for shop-local calendar dates ("YYYY-MM-DD") and times ("09:15").
// Shops are in Germany: today is computed in Europe/Berlin, labels are
// English with day-month order and a 24-hour clock.

const TZ = "Europe/Berlin";

/** Today's date in the shop's time zone, as "YYYY-MM-DD". */
export function todayIn(timeZone: string = TZ): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** A calendar date as a UTC Date at midnight, so formatting never shifts the day. */
function utc(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function addDays(date: string, days: number): string {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function fmt(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(utc(date));
}

/** "Sat" */
export const weekdayShort = (date: string) => fmt(date, { weekday: "short" });
/** "20" */
export const dayOfMonth = (date: string) => fmt(date, { day: "numeric" });
/** "Dec" */
export const monthShort = (date: string) => fmt(date, { month: "short" });
/** "Saturday, 20 December 2026" */
export const dateLong = (date: string) =>
  fmt(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** "Today", "Tomorrow" or "Sat, 20 Dec". */
export function relDay(date: string, timeZone: string = TZ): string {
  const today = todayIn(timeZone);
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return fmt(date, { weekday: "short", day: "numeric", month: "short" });
}

/** "09:15" plus minutes → "10:45" (same day, 24-hour clock). */
export function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** "1 h 30 min", "45 min". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Morning / Afternoon / Evening for grouping slots. */
export function dayPart(time: string): "Morning" | "Afternoon" | "Evening" {
  const h = Number(time.split(":")[0]);
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
}
