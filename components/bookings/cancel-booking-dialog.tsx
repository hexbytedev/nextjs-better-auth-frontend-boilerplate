"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarX, CircleAlert } from "lucide-react";
import { ApiError, api, formatDate, type CustomerBooking } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function cancelError(error: unknown): { message: string; signIn?: boolean } {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return { message: "Your session has ended. Sign in again to cancel this visit.", signIn: true };
      case 404:
        return { message: "We couldn't find this visit. It may have been removed." };
      case 409:
        return { message: "This visit can no longer be cancelled. Reload the page to see its current status." };
      case 0:
        return { message: "We couldn't reach Morrow. Check your connection and try again." };
    }
  }
  return { message: "We couldn't cancel this visit right now. Please try again in a moment." };
}

/** Confirm, then cancel one of the customer's visits. */
export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
  onCancelled,
}: {
  booking: CustomerBooking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelled: (booking: CustomerBooking) => void;
}) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<{ message: string; signIn?: boolean } | null>(null);

  const staffFirst = booking.staff?.name?.split(" ")[0];
  const shopName = booking.shop.name || "the shop";

  async function confirm() {
    setIsPending(true);
    setError(null);
    try {
      const cancelled = await api.me.cancelBooking(booking.id);
      onCancelled(cancelled);
      onOpenChange(false);
    } catch (err) {
      setError(cancelError(err));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        if (!next) setError(null);
        onOpenChange(next);
      }}
    >
      <DialogContent role="alertdialog" showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarX className="size-4 text-destructive" aria-hidden="true" />
            Cancel this visit?
          </DialogTitle>
          <DialogDescription>
            Your {booking.start} time on {formatDate(booking.date)}
            {staffFirst ? ` with ${staffFirst}` : ""} at {shopName} will be released so someone else can book it.
            Nothing has been paid yet, so cancelling is free.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>
              <p>{error.message}</p>
              {error.signIn ? (
                <Link href={`/sign-in?callbackURL=${encodeURIComponent(`/bookings/${booking.id}`)}`}>Sign in</Link>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={isPending} />}>Keep my visit</DialogClose>
          <Button
            variant="destructive"
            onClick={confirm}
            disabled={isPending}
            aria-busy={isPending}
          >
            {isPending ? "Cancelling…" : "Yes, cancel visit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
