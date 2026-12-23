"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api, ApiError, qk, useApi, type StaffVisit } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/studio/calendar/status-badge";
import { formatDayFull, NEXT_ACTION, todayIn } from "@/components/studio/calendar/utils";
import { EmptyState, ErrorState } from "@/components/discovery/states";
import type { BookingStatus } from "@/lib/api";

/** A staff member's own day: today and the next 7 days, no prices or phones. */
export function StaffVisits() {
  const { data, error, reload } = useApi(qk.staffVisits(), api.staffSelf.visits);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function advance(visit: StaffVisit) {
    setBusy(visit.id);
    setActionError(null);
    try {
      await api.staffSelf.advance(visit.id, visit.status);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "That didn't work. Please try again.");
      reload();
    } finally {
      setBusy(null);
    }
  }

  const days = [...new Set((data ?? []).map((v) => v.date))];

  return (
    <div className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-6 px-4 py-8">
      <header>
        <h1 className="editorial text-4xl sm:text-5xl">My visits</h1>
        <p className="text-sm text-muted-foreground">Today and the next 7 days. Tap through each visit as you go.</p>
      </header>
      {actionError ? <p role="alert" className="text-sm text-destructive">{actionError}</p> : null}
      {error && !data ? (
        error.status === 403 ? (
          <EmptyState title="Nothing to show for this account" description={error.message} />
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )
      ) : !data ? (
        <Skeleton className="h-64 w-full" />
      ) : !days.length ? (
        <EmptyState title="No visits this week" description="New bookings show up here." />
      ) : (
        days.map((date) => {
          const list = data.filter((v) => v.date === date);
          const today = date === todayIn(list[0].timeZone);
          return (
            <Card key={date}>
              <CardHeader>
                <CardTitle>{today ? "Today" : formatDayFull(date)}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {list.map((v) => {
                    const next = NEXT_ACTION[v.status as BookingStatus];
                    return (
                      <li key={v.id} className="flex flex-wrap items-center gap-3 py-3">
                        <span className="w-24 shrink-0 text-sm font-medium tabular-nums">{v.start}–{v.end}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{v.client.name}</span>
                          <span className="block text-xs text-muted-foreground">{v.items.map((i) => i.name).join(" + ")}</span>
                          {v.note ? <span className="block text-xs">“{v.note}”</span> : null}
                          <StatusBadge status={v.status} className="mt-1" />
                        </span>
                        {/* Check-in is only possible on the day of the visit. */}
                        {next && (today || v.status !== "confirmed") ? (
                          <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => advance(v)}>
                            {busy === v.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                            {next}
                          </Button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
