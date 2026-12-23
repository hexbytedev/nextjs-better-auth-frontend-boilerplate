import Link from "next/link";
import { Building2, ChevronRight, UserRound } from "lucide-react";
import { formatDate, formatPrice, type CustomerBooking } from "@/lib/api";
import { BookingStatusBadge } from "./booking-status-badge";
import { DateTile } from "./date-tile";
import { durationLabel, durationMinutes, relativeDay, serviceNames } from "./booking-utils";

/** One visit in the list; the whole card opens the visit. */
export function BookingCard({ booking, upcoming }: { booking: CustomerBooking; upcoming: boolean }) {
  const names = serviceNames(booking);
  const when = `${formatDate(booking.date)}, ${booking.start}`;
  const rel = upcoming ? relativeDay(booking.date, booking.timeZone || undefined) : "";
  const place = [booking.shop.district, booking.shop.city].filter(Boolean).join(", ");

  return (
    <li>
      <Link
        href={`/bookings/${booking.id}`}
        className="group flex items-center gap-4 rounded-[min(var(--radius-4xl),24px)] bg-card p-4 text-card-foreground shadow-sm ring-1 ring-foreground/5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 dark:ring-foreground/10"
      >
        <DateTile date={booking.date} muted={!upcoming} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge booking={booking} />
            {rel ? <span className="text-xs text-muted-foreground">{rel}</span> : null}
          </span>
          <span className="mt-1.5 block truncate font-medium text-foreground">{names}</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <Building2 className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {booking.shop.name || "Shop"}
              {place ? ` · ${place}` : ""}
            </span>
          </span>
          <span className="mt-0.5 block text-sm text-muted-foreground">
            <time dateTime={booking.startsAt}>{when}</time>
          </span>
          {booking.staff?.name ? (
            <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <UserRound className="size-3.5 shrink-0" aria-hidden="true" />
              with {booking.staff.name}
            </span>
          ) : null}
        </span>
        <span className="hidden shrink-0 text-right sm:block">
          <span className="block font-medium tabular-nums text-foreground">{formatPrice(booking.totalCents, booking.currency || "EUR")}</span>
          <span className="block text-xs text-muted-foreground">
            incl. VAT{durationMinutes(booking) ? ` · ${durationLabel(durationMinutes(booking))}` : ""}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </li>
  );
}
