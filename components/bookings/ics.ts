import type { CustomerBooking } from "@/lib/api";
import { serviceNames, shopAddress } from "./booking-utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO time → 20261219T091500Z (UTC). */
function utcStamp(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Escape text values per RFC 5545. */
function escText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (approximated by characters). */
function fold(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 75));
  rest = rest.slice(75);
  while (rest.length) {
    parts.push(` ${rest.slice(0, 74)}`);
    rest = rest.slice(74);
  }
  return parts.join("\r\n");
}

/** An iCalendar file for one visit, with a reminder two hours before. */
export function bookingIcs(booking: CustomerBooking): string {
  const names = serviceNames(booking);
  const shopName = booking.shop.name || "Morrow";
  const address = shopAddress(booking.shop);
  const description = [
    `${names} with ${booking.staff?.name || shopName}.`,
    booking.note ? `Note: ${booking.note}` : "",
    booking.shop.phone ? `Questions? ${booking.shop.phone}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Morrow Marketplace//Visits//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:booking-${booking.id}@morrow.studio`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(booking.startsAt)}`,
    `DTEND:${utcStamp(booking.endsAt)}`,
    `SUMMARY:${escText(`${names} · ${shopName}`)}`,
    `DESCRIPTION:${escText(description)}`,
    `LOCATION:${escText([shopName, address].filter(Boolean).join(", "))}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escText(`${shopName} in two hours`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Download the visit's .ics file in the browser. */
export function downloadBookingIcs(booking: CustomerBooking): void {
  const blob = new Blob([bookingIcs(booking)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `morrow-visit-${booking.date}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
