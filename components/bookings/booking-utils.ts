import type { CustomerBooking } from "@/lib/api";

/** "Cut + Colour" — the booked services in one line. */
export function serviceNames(booking: Pick<CustomerBooking, "items">): string {
  const names = booking.items.map((item) => item.name).filter(Boolean);
  return names.length ? names.join(" + ") : "Visit";
}

/** Minutes the whole visit takes. */
export function durationMinutes(booking: Pick<CustomerBooking, "items" | "startsAt" | "endsAt">): number {
  const fromItems = booking.items.reduce((sum, item) => sum + item.durationMinutes, 0);
  if (fromItems > 0) return fromItems;
  const diff = (Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60000;
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff) : 0;
}

/** "1 h 15 min", "45 min" (English UI). */
export function durationLabel(minutes: number): string {
  if (minutes <= 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Street, postcode and city in one line, German order. */
export function shopAddress(shop: CustomerBooking["shop"]): string {
  const locality = [shop.postcode, shop.city].filter(Boolean).join(" ");
  return [shop.street, locality].filter(Boolean).join(", ");
}

/** Google Maps search for the shop, by name and address. */
export function directionsUrl(shop: CustomerBooking["shop"]): string {
  const query = [shop.name, shopAddress(shop)].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Digits and a leading plus, for tel: links. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** A customer can cancel before the service has started and before the visit is over. */
export function canCancel(booking: Pick<CustomerBooking, "status" | "endsAt">): boolean {
  if (booking.status === "checked-in") return true;
  if (booking.status !== "confirmed") return false;
  return Date.now() < Date.parse(booking.endsAt);
}

/** Still ahead and not closed: worth adding to a calendar. */
export function isOpenUpcoming(booking: Pick<CustomerBooking, "status" | "endsAt">): boolean {
  return (
    (booking.status === "confirmed" || booking.status === "checked-in") &&
    Date.now() < Date.parse(booking.endsAt)
  );
}

/** "Today", "Tomorrow", "In 3 days" — by the shop's calendar date. */
export function relativeDay(date: string, timeZone = "Europe/Berlin"): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  if (!Number.isFinite(days)) return "";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1 && days < 7) return `In ${days} days`;
  return "";
}
