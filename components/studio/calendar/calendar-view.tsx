"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ListChecks, Loader2, Plus } from "lucide-react";

import { api, formatPrice, useApi, type ShopBooking, qk } from "@/lib/api";
import { useStudioShop } from "@/components/studio/shop-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { allowedActions, BookingDialog, type BookingAction } from "./booking-dialog";
import { EmptyState, ErrorAlert, LoadingBlock, PageHeader, selectClass } from "./states";
import { NewBookingDialog } from "./new-booking-dialog";
import { StatusBadge } from "./status-badge";
import { Timeline } from "./timeline";
import {
  addDays,
  dayOfMonth,
  DAYS,
  downloadCsv,
  errorMessage,
  formatDayFull,
  formatDayMedium,
  isOpenStatus,
  nowMinutesIn,
  startOfWeek,
  statusLabel,
  STATUS_LABEL,
  TIME_ZONE,
  todayIn,
} from "./utils";

const STATUSES = Object.keys(STATUS_LABEL);

export function CalendarView() {
  const { shop, shopId } = useStudioShop();
  const timeZone = shop.timeZone || TIME_ZONE;
  const [today] = useState(() => todayIn(timeZone));
  const [nowMinutes] = useState(() => nowMinutesIn(timeZone));
  const [date, setDate] = useState(today);
  const [staffFilter, setStaffFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [pending, setPending] = useState<{ id: number; action: BookingAction } | null>(null);
  const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [creating, setCreating] = useState(false);

  const weekStart = startOfWeek(date);
  const ws = api.workspace(shopId);

  const staffQ = useApi(qk.staff(shopId), () => api.workspace(shopId).staff());
  const bookingsQ = useApi(qk.bookings(shopId, weekStart, 7), () =>
    api.workspace(shopId).bookings({ date: weekStart, days: 7 })
  );
  const blockedQ = useApi(qk.blocked(shopId), () => api.workspace(shopId).blockedTimes());

  const staff = useMemo(() => staffQ.data ?? [], [staffQ.data]);
  const weekBookings = useMemo(() => bookingsQ.data ?? [], [bookingsQ.data]);

  const dayList = useMemo(
    () =>
      weekBookings
        .filter(
          (b) =>
            b.date === date &&
            (staffFilter === "all" || String(b.staff.id) === staffFilter) &&
            (statusFilter === "all" || b.status === statusFilter)
        )
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [weekBookings, date, staffFilter, statusFilter]
  );

  const timelineStaff = staff.filter(
    (s) =>
      (staffFilter === "all" ? s.active : String(s.id) === staffFilter) ||
      dayList.some((b) => b.staff.id === s.id)
  );

  const live = dayList.filter((b) => isOpenStatus(b.status));
  const bookedValue = live.reduce((sum, b) => sum + b.totalCents, 0);
  const completed = dayList.filter((b) => b.status === "completed").length;
  const closed = dayList.length - live.length;
  const filtersOn = staffFilter !== "all" || statusFilter !== "all";
  const openBooking = weekBookings.find((b) => b.id === openId) ?? null;

  async function runAction(booking: ShopBooking, action: BookingAction) {
    setPending({ id: booking.id, action });
    setActionError(null);
    try {
      const updated =
        action === "advance"
          ? await ws.advanceBooking(booking.id, booking.status)
          : action === "cancel"
            ? await ws.cancelBooking(booking.id)
            : await ws.noShow(booking.id);
      setAnnouncement(`${booking.customer.name}: ${statusLabel(updated.status).toLowerCase()}`);
      if (action !== "advance") setOpenId(null);
      bookingsQ.reload();
    } catch (err) {
      setActionError({ id: booking.id, message: errorMessage(err) });
      // A 409 usually means someone else moved it: show the fresh state.
      bookingsQ.reload();
    } finally {
      setPending(null);
    }
  }

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["Date", "Start", "End", "Client", "Mobile", "Services", "Staff", "Status", "Source", "Price incl. VAT (EUR)"],
    ];
    for (const b of dayList) {
      rows.push([
        b.date,
        b.start,
        b.end,
        b.customer.name,
        b.customer.mobile,
        b.items.map((i) => i.name).join(" + "),
        b.staff.name,
        statusLabel(b.status),
        b.source === "marketplace" ? "Marketplace" : "Own booking",
        (b.totalCents / 100).toFixed(2),
      ]);
    }
    downloadCsv(`morrow-orders-${date}.csv`, rows);
    setAnnouncement(`Exported ${rows.length - 1} orders`);
  }

  const loading = (staffQ.isLoading && !staffQ.data) || (bookingsQ.isLoading && !bookingsQ.data);
  const loadError = staffQ.error ?? bookingsQ.error;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeader
        eyebrow="Shop workspace · Calendar"
        title="Calendar"
        description="Team schedule and the day's order queue."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!dayList.length}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            <Button onClick={() => setCreating(true)} disabled={shop.status !== "live"}>
              <Plus aria-hidden="true" />
              New booking
            </Button>
          </>
        }
      />
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1" role="group" aria-label="Change day">
          <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDate(today)}
            aria-current={date === today ? "date" : undefined}
          >
            Today
          </Button>
          <Button variant="outline" size="icon" aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <h2 className="text-base font-semibold" aria-live="polite">
          {formatDayFull(date)}
        </h2>
        <div className="ml-auto flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="cal-staff">
            Staff
          </label>
          <select
            id="cal-staff"
            className={selectClass}
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
          >
            <option value="all">All staff</option>
            {staff.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
                {s.active ? "" : " (inactive)"}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="cal-status">
            Status
          </label>
          <select
            id="cal-status"
            className={selectClass}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-7 gap-1.5" role="group" aria-label="Week">
        {DAYS.map((d, i) => {
          const day = addDays(weekStart, i);
          const n = weekBookings.filter((b) => b.date === day && isOpenStatus(b.status)).length;
          const selected = day === date;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setDate(day)}
              aria-pressed={selected}
              aria-label={`${formatDayMedium(day)}, ${n} ${n === 1 ? "visit" : "visits"}`}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl border px-1 py-2 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-muted"
              )}
            >
              <span className="flex items-center gap-1 font-medium">
                {d.short}
                {day === today ? (
                  <span
                    className={cn("size-1.5 rounded-full", selected ? "bg-primary-foreground" : "bg-primary")}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
              <span className="text-lg font-semibold tabular-nums">{dayOfMonth(day)}</span>
              <span className={cn(selected ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {bookingsQ.isLoading && !bookingsQ.data ? "…" : `${n} ${n === 1 ? "visit" : "visits"}`}
              </span>
            </button>
          );
        })}
      </div>

      {loadError ? (
        <ErrorAlert
          title="Couldn't load the calendar"
          message={errorMessage(loadError)}
          onRetry={() => {
            staffQ.reload();
            bookingsQ.reload();
          }}
        />
      ) : loading ? (
        <LoadingBlock label="Loading the calendar…" />
      ) : (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Visits", String(live.length)],
              ["Booked value", formatPrice(bookedValue)],
              ["Completed", String(completed)],
              ["Cancelled / no-show", String(closed)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-card px-4 py-3 shadow-sm ring-1 ring-foreground/5">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="py-0" aria-label="Team timeline">
              {timelineStaff.length ? (
                <Timeline
                  date={date}
                  today={today}
                  nowMinutes={nowMinutes}
                  staff={timelineStaff}
                  bookings={dayList}
                  blocked={blockedQ.data ?? []}
                  onOpen={(b) => {
                    setActionError(null);
                    setOpenId(b.id);
                  }}
                />
              ) : (
                <EmptyState title="No active team members">
                  <span>Add specialists under Team to see their schedule here.</span>
                </EmptyState>
              )}
            </Card>

            <Card id="queue" aria-labelledby="queue-title">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle id="queue-title">Order queue</CardTitle>
                <span className="text-xs text-muted-foreground">{live.length} open</span>
              </CardHeader>
              <CardContent className="px-0">
                {bookingsQ.isLoading ? (
                  <p className="flex items-center gap-2 px-5 pb-2 text-xs text-muted-foreground" role="status">
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    Refreshing…
                  </p>
                ) : null}
                {dayList.length ? (
                  <ul className="divide-y divide-border">
                    {dayList.map((b) => {
                      const a = allowedActions(b, today);
                      const busy = pending?.id === b.id;
                      return (
                        <li key={b.id} className="flex items-start gap-3 px-5 py-3">
                          <button
                            type="button"
                            className="min-w-0 flex-1 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                            onClick={() => {
                              setActionError(null);
                              setOpenId(b.id);
                            }}
                          >
                            <span className="block truncate font-medium">
                              {b.customer.name}
                              {b.source === "marketplace" ? (
                                <span className="ml-1.5 text-xs font-normal text-primary">via Morrow</span>
                              ) : null}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {b.start} · {b.items.map((i) => i.name).join(" + ")} · {b.staff.name}
                            </span>
                            <StatusBadge status={b.status} className="mt-1" />
                          </button>
                          {a.next && a.canAdvance ? (
                            <Button
                              size="sm"
                              variant={b.status === "in-service" ? "default" : "outline"}
                              disabled={busy}
                              onClick={() => runAction(b, "advance")}
                            >
                              {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                              {a.next}
                            </Button>
                          ) : null}
                          {actionError?.id === b.id && openId !== b.id ? (
                            <p role="alert" className="sr-only">
                              {actionError.message}
                            </p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState
                    icon={<ListChecks aria-hidden="true" />}
                    title={filtersOn ? "Nothing matches these filters" : "No orders this day"}
                  >
                    {filtersOn ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setStaffFilter("all");
                          setStatusFilter("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : null}
                  </EmptyState>
                )}
                {actionError && !openBooking ? (
                  <p role="alert" className="px-5 pt-2 text-sm text-destructive">
                    {actionError.message}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {creating ? (
        <NewBookingDialog
          staff={staff}
          initialDate={date}
          onClose={() => setCreating(false)}
          onBooked={(summary, day) => {
            setCreating(false);
            setDate(day);
            setAnnouncement(`Booked ${summary}`);
          }}
        />
      ) : null}

      <BookingDialog
        booking={openBooking}
        today={today}
        pending={pending && openBooking && pending.id === openBooking.id ? pending.action : null}
        error={actionError && openBooking && actionError.id === openBooking.id ? actionError.message : null}
        onAction={runAction}
        onOpenChange={(open) => {
          if (!open) {
            setOpenId(null);
            setActionError(null);
          }
        }}
      />
    </div>
  );
}
