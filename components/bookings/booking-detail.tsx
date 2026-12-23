"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  CalendarX,
  CircleCheck,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  StickyNote,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { api, formatDate, formatPrice, useApi, type CustomerBooking, qk } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiErrorState } from "./api-error-state";
import { BookingStatusBadge } from "./booking-status-badge";
import { CancelBookingDialog } from "./cancel-booking-dialog";
import { DateTile } from "./date-tile";
import {
  canCancel,
  directionsUrl,
  durationLabel,
  durationMinutes,
  isOpenUpcoming,
  serviceNames,
  shopAddress,
  telHref,
} from "./booking-utils";
import { downloadBookingIcs } from "./ics";

/** One visit: when, where, who, what it costs; cancel, directions, calendar. */
export function BookingDetail({ id }: { id: string }) {
  const { data, error, isLoading, reload } = useApi(qk.myBooking(id), () => api.me.booking(id));
  // A cancellation replaces the loaded visit with the server's answer.
  const [override, setOverride] = useState<CustomerBooking | null>(null);
  const booking = override && String(override.id) === id ? override : data;

  return (
    <div className="space-y-6">
      <Link
        href="/bookings"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft aria-hidden="true" />
        My appointments
      </Link>

      {error && !booking ? (
        <ApiErrorState
          error={error}
          callbackURL={`/bookings/${id}`}
          onRetry={reload}
          title="We couldn't load this visit"
          notFoundMessage="We couldn't find this visit. It may belong to another account."
        />
      ) : isLoading && !booking ? (
        <DetailSkeleton />
      ) : booking ? (
        <Detail booking={booking} onChange={setOverride} />
      ) : null}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading this visit…</span>
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-20 w-full rounded-3xl" />
      <Skeleton className="h-64 w-full rounded-3xl" />
    </div>
  );
}

function Detail({ booking, onChange }: { booking: CustomerBooking; onChange: (b: CustomerBooking) => void }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const names = serviceNames(booking);
  const upcoming = isOpenUpcoming(booking);
  const cancellable = canCancel(booking);
  const minutes = durationMinutes(booking);
  const address = shopAddress(booking.shop);
  const currency = booking.currency || "EUR";
  const longDate = formatDate(booking.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <article aria-labelledby="booking-title" className="space-y-6">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <header className="space-y-2">
        <BookingStatusBadge booking={booking} />
        <h1 id="booking-title" className="editorial text-4xl sm:text-5xl">
          {names}
        </h1>
      </header>

      {announcement ? (
        <div className="flex items-start gap-2 rounded-2xl border bg-card px-4 py-3 text-sm">
          <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <strong className="font-medium">Visit cancelled.</strong> Your time has been released. Nothing was charged.
          </span>
        </div>
      ) : null}

      <div className="flex items-center gap-4">
        <DateTile date={booking.date} muted={!upcoming} />
        <div>
          <p className="text-lg font-medium">
            <time dateTime={booking.startsAt}>{longDate}</time>
          </p>
          <p className="text-sm text-muted-foreground">
            {booking.start}–{booking.end}
            {minutes ? ` · ${durationLabel(minutes)}` : ""}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-5">
          <dl className="space-y-4">
            {booking.staff?.name ? (
              <Row icon={UserCheck} label="Specialist">
                {booking.staff.name}
              </Row>
            ) : null}
            <Row icon={MapPin} label="Shop">
              <Link href={`/shops/${booking.shop.id}`} className="font-medium underline-offset-4 hover:underline">
                {booking.shop.name || "Shop"}
              </Link>
              {booking.shop.district ? (
                <span className="text-muted-foreground"> · {booking.shop.district}</span>
              ) : null}
              {address ? <span className="block text-muted-foreground">{address}</span> : null}
              <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                <a
                  href={directionsUrl(booking.shop)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                >
                  <Navigation className="size-3.5" aria-hidden="true" />
                  Directions
                  <span className="sr-only"> (opens Google Maps in a new tab)</span>
                </a>
                {booking.shop.phone ? (
                  <a
                    href={telHref(booking.shop.phone)}
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    <Phone className="size-3.5" aria-hidden="true" />
                    {booking.shop.phone}
                  </a>
                ) : null}
              </span>
            </Row>
            {booking.note ? (
              <Row icon={StickyNote} label="Your note">
                <span className="whitespace-pre-line">{booking.note}</span>
              </Row>
            ) : null}
          </dl>

          <Separator />

          <section aria-labelledby="treatments-title" className="space-y-3">
            <h2 id="treatments-title" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Treatments
            </h2>
            <ul className="space-y-2">
              {booking.items.map((item, index) => (
                <li key={`${item.offerId}-${index}`} className="flex items-baseline justify-between gap-4">
                  <span>
                    {item.name}
                    {item.durationMinutes ? (
                      <span className="text-muted-foreground"> · {durationLabel(item.durationMinutes)}</span>
                    ) : null}
                  </span>
                  <span className="tabular-nums">{formatPrice(item.priceCents, currency)}</span>
                </li>
              ))}
            </ul>
            <Separator />
            <div className="flex items-baseline justify-between gap-4 font-medium">
              <span>Total</span>
              <span className="text-lg tabular-nums">{formatPrice(booking.totalCents, currency)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              incl. 19% VAT.{" "}
              {upcoming ? "Pay at the shop after your visit — nothing is due until then." : ""}
            </p>
          </section>

          {upcoming ? (
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Nothing paid yet — cancelling is free.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        {cancellable ? (
          <Button variant="destructive" onClick={() => setConfirmOpen(true)} className="sm:mr-auto">
            <CalendarX aria-hidden="true" />
            Cancel visit
          </Button>
        ) : (
          <span className="hidden sm:mr-auto sm:block" />
        )}
        {upcoming && booking.shop.phone ? (
          <a href={telHref(booking.shop.phone)} className={buttonVariants({ variant: "outline" })}>
            <Phone aria-hidden="true" />
            Call shop
          </a>
        ) : null}
        {upcoming ? (
          <Button onClick={() => downloadBookingIcs(booking)}>
            <CalendarPlus aria-hidden="true" />
            Add to calendar
          </Button>
        ) : (
          <Link href={`/shops/${booking.shop.id}`} className={buttonVariants()}>
            <CalendarPlus aria-hidden="true" />
            Book this again
          </Link>
        )}
      </div>

      <CancelBookingDialog
        booking={booking}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onCancelled={(cancelled) => {
          onChange(cancelled);
          setAnnouncement("Visit cancelled. Your time has been released.");
        }}
      />
    </article>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm">{children}</dd>
      </div>
    </div>
  );
}
