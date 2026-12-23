"use client";

import { useState } from "react";
import { Loader2, Phone } from "lucide-react";

import { formatPrice, type ShopBooking } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { StatusBadge } from "./status-badge";
import { formatDayMedium, formatDuration, NEXT_ACTION, toMinutes } from "./utils";

export type BookingAction = "advance" | "cancel" | "no-show";

/** Which actions a visit allows, mirroring the backend rules. */
export function allowedActions(booking: ShopBooking, today: string) {
  const next = NEXT_ACTION[booking.status as keyof typeof NEXT_ACTION];
  return {
    next,
    /** Check-in only on the day of the visit. */
    canAdvance: Boolean(next) && (booking.status !== "confirmed" || booking.date === today),
    canCancel: booking.status === "confirmed" || booking.status === "checked-in",
    /** Never checked in, and not before the visit was to start. */
    canNoShow:
      booking.status === "confirmed" && new Date(booking.startsAt).getTime() <= Date.now(),
  };
}

const CONFIRM_COPY: Record<"cancel" | "no-show", { title: string; body: string; label: string }> = {
  cancel: {
    title: "Cancel this visit?",
    body: "The customer is told the shop cancelled, and the time becomes bookable again. This can't be undone.",
    label: "Cancel visit",
  },
  "no-show": {
    title: "Mark as no-show?",
    body: "Use this when the customer didn't come. The visit is closed and can't be reopened.",
    label: "Mark as no-show",
  },
};

export function BookingDialog({
  booking,
  today,
  pending,
  error,
  onAction,
  onOpenChange,
}: {
  booking: ShopBooking | null;
  today: string;
  pending: BookingAction | null;
  error: string | null;
  onAction: (booking: ShopBooking, action: BookingAction) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [confirming, setConfirming] = useState<"cancel" | "no-show" | null>(null);
  const open = booking !== null;

  if (!booking) {
    return <Dialog open={false} onOpenChange={onOpenChange} />;
  }

  const actions = allowedActions(booking, today);
  const minutes = toMinutes(booking.end) - toMinutes(booking.start);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setConfirming(null);
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        {confirming ? (
          <>
            <DialogHeader>
              <DialogTitle>{CONFIRM_COPY[confirming].title}</DialogTitle>
              <DialogDescription>
                {booking.customer.name} · {formatDayMedium(booking.date)}, {booking.start}.{" "}
                {CONFIRM_COPY[confirming].body}
              </DialogDescription>
            </DialogHeader>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirming(null)} disabled={pending !== null}>
                Keep it
              </Button>
              <Button
                variant="destructive"
                disabled={pending !== null}
                onClick={() => onAction(booking, confirming)}
              >
                {pending === confirming ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                {CONFIRM_COPY[confirming].label}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{booking.customer.name || "Customer"}</DialogTitle>
              <DialogDescription>
                {formatDayMedium(booking.date)} · {booking.start}–{booking.end} ({formatDuration(minutes)}) with{" "}
                {booking.staff.name}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={booking.status} />
              <Badge variant="outline">
                {booking.source === "marketplace" ? "Booked via Morrow" : "Own booking"}
              </Badge>
              {booking.cancelledBy ? (
                <span className="text-xs text-muted-foreground">
                  Cancelled by the {booking.cancelledBy}
                </span>
              ) : null}
            </div>

            <ul className="divide-y divide-border rounded-2xl border border-border">
              {booking.items.map((item) => (
                <li key={item.offerId} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    <span className="font-medium text-foreground">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDuration(item.durationMinutes)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPrice(item.priceCents, booking.currency)}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 px-3 py-2 font-medium">
                <span>
                  Total <span className="text-xs font-normal text-muted-foreground">incl. 19% VAT</span>
                </span>
                <span className="tabular-nums">{formatPrice(booking.totalCents, booking.currency)}</span>
              </li>
            </ul>

            {booking.customer.mobile ? (
              <a
                href={`tel:${booking.customer.mobile}`}
                className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
              >
                <Phone className="size-4" aria-hidden="true" />
                {booking.customer.mobile}
              </a>
            ) : null}
            {booking.note ? (
              <p className="rounded-2xl bg-muted px-3 py-2 text-sm">
                <span className="font-medium">Note: </span>
                {booking.note}
              </p>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}

            {actions.next || actions.canCancel || actions.canNoShow ? (
              <DialogFooter className="sm:justify-between">
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  {actions.canCancel ? (
                    <Button variant="ghost" onClick={() => setConfirming("cancel")} disabled={pending !== null}>
                      Cancel visit
                    </Button>
                  ) : null}
                  {actions.canNoShow ? (
                    <Button variant="ghost" onClick={() => setConfirming("no-show")} disabled={pending !== null}>
                      No-show
                    </Button>
                  ) : null}
                </div>
                {actions.next ? (
                  <Button
                    onClick={() => onAction(booking, "advance")}
                    disabled={!actions.canAdvance || pending !== null}
                    title={actions.canAdvance ? undefined : "Check-in is only possible on the day of the visit"}
                  >
                    {pending === "advance" ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                    {actions.next}
                  </Button>
                ) : null}
              </DialogFooter>
            ) : null}
            {actions.next && !actions.canAdvance ? (
              <p className="text-xs text-muted-foreground">Check-in opens on the day of the visit.</p>
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
