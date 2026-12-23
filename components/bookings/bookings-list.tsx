"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarPlus, History, Search } from "lucide-react";
import { api, useApi, type CustomerBooking, qk } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiErrorState } from "./api-error-state";
import { BookingCard } from "./booking-card";

export type BookingsTab = "upcoming" | "past";

/** Upcoming and past visits at every shop, in two tabs. */
export function BookingsList({ initialTab }: { initialTab: BookingsTab }) {
  const [tab, setTab] = useState<BookingsTab>(initialTab);
  const router = useRouter();
  const pathname = usePathname();
  const { data, error, isLoading, reload } = useApi(qk.myBookings(), api.me.bookings);

  const changeTab = useCallback(
    (value: unknown) => {
      const next: BookingsTab = value === "past" ? "past" : "upcoming";
      setTab(next);
      router.replace(next === "past" ? `${pathname}?tab=past` : pathname, { scroll: false });
    },
    [router, pathname]
  );

  const upcoming = data?.upcoming ?? [];
  const past = data?.past ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Your visits</p>
          <h1 className="editorial text-4xl sm:text-5xl">My appointments</h1>
        </div>
        <Link href="/explore" className={buttonVariants({ size: "lg" })}>
          <Search aria-hidden="true" />
          Book at a shop
        </Link>
      </header>

      {error && !data ? (
        <ApiErrorState
          error={error}
          callbackURL="/bookings"
          onRetry={reload}
          title="We couldn't load your appointments"
        />
      ) : (
        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList aria-label="Appointments">
            <TabsTrigger value="upcoming" className="px-3">
              Upcoming
              <Count value={data ? upcoming.length : null} />
            </TabsTrigger>
            <TabsTrigger value="past" className="px-3">
              Past visits
              <Count value={data ? past.length : null} />
            </TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming" className="pt-4">
            <Panel bookings={upcoming} upcoming isLoading={isLoading && !data} />
          </TabsContent>
          <TabsContent value="past" className="pt-4">
            <Panel bookings={past} upcoming={false} isLoading={isLoading && !data} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function Count({ value }: { value: number | null }) {
  if (value === null) return null;
  return (
    <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{value}</span>
  );
}

function Panel({
  bookings,
  upcoming,
  isLoading,
}: {
  bookings: CustomerBooking[];
  upcoming: boolean;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div aria-busy="true" aria-live="polite" className="space-y-3">
        <span className="sr-only">Loading your appointments…</span>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-3xl" />
        ))}
      </div>
    );
  }

  if (!bookings.length) {
    const Icon = upcoming ? CalendarPlus : History;
    return (
      <div className="flex flex-col items-center gap-3 rounded-[min(var(--radius-4xl),24px)] bg-card px-6 py-12 text-center ring-1 ring-foreground/5 dark:ring-foreground/10">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
          <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
        </span>
        <p className="font-medium">{upcoming ? "No visits booked yet" : "No past visits yet"}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {upcoming
            ? "Compare shops in your city and book in under a minute."
            : "Visits you've had or cancelled will appear here."}
        </p>
        <Link href="/explore" className={buttonVariants({ className: "mt-2" })}>
          <Search aria-hidden="true" />
          Find a shop
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {bookings.map((booking) => (
        <BookingCard key={booking.id} booking={booking} upcoming={upcoming} />
      ))}
    </ul>
  );
}
