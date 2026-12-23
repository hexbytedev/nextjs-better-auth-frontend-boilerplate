"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApi, type DaySlots, type Slot } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/discovery/states";
import { dayPart } from "@/components/discovery/dates";
import { addDays, formatDayFull, formatDayMedium } from "@/components/studio/calendar/utils";
import { cn } from "@/lib/utils";

const DAYS_SHOWN = 7;

/**
 * A week of free times, one request per week. `load` is the public or the
 * shop's own slots call; `queryKey` must change with everything `load` uses.
 */
export function SlotPicker({
  queryKey,
  load,
  minDate,
  maxDate,
  value,
  onSelect,
}: {
  queryKey: (from: string) => readonly unknown[];
  load: (from: string, days: number) => Promise<DaySlots>;
  minDate: string;
  maxDate?: string;
  /** The chosen `startsAt`. */
  value?: string;
  onSelect?: (slot: Slot) => void;
}) {
  const [from, setFrom] = useState(minDate);
  const [picked, setPicked] = useState<string | null>(null);
  const { data, error, isLoading, reload } = useApi(queryKey(from), () => load(from, DAYS_SHOWN));

  const dates = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(from, i)).filter(
    (d) => !maxDate || d <= maxDate
  );
  const slots = data?.slots ?? [];
  const selectedDate = slots.find((s) => s.startsAt === value)?.date;
  // The chosen day, else the day of the chosen time, else the first with a free time.
  const date =
    (picked && dates.includes(picked) ? picked : null) ??
    selectedDate ??
    dates.find((d) => slots.some((s) => s.date === d)) ??
    dates[0];
  const daySlots = slots.filter((s) => s.date === date);
  const parts = (["Morning", "Afternoon", "Evening"] as const)
    .map((part) => ({ part, list: daySlots.filter((s) => dayPart(s.start) === part) }))
    .filter((p) => p.list.length);

  function move(days: number) {
    const next = addDays(from, days);
    setFrom(next < minDate ? minDate : next);
    setPicked(null);
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Earlier days"
          disabled={from <= minDate}
          onClick={() => move(-DAYS_SHOWN)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <div className="grid flex-1 grid-cols-4 gap-1.5 sm:grid-cols-7" role="group" aria-label="Day">
          {dates.map((d) => {
            const count = slots.filter((s) => s.date === d).length;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === date}
                aria-label={`${formatDayFull(d)}, ${count} free times`}
                onClick={() => setPicked(d)}
                className={cn(
                  "rounded-2xl border px-1 py-2 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                  d === date ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                  data && !count && d !== date && "text-muted-foreground"
                )}
              >
                <span className="block font-medium">{formatDayMedium(d)}</span>
                <span className="block opacity-80">{data ? (count ? `${count} free` : "full") : "…"}</span>
              </button>
            );
          })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Later days"
          disabled={Boolean(maxDate && addDays(from, DAYS_SHOWN) > maxDate)}
          onClick={() => move(DAYS_SHOWN)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton className="h-32 w-full" />
      ) : parts.length ? (
        <div className={cn("grid gap-4", isLoading && "opacity-60")} aria-busy={isLoading}>
          {parts.map(({ part, list }) => (
            <div key={part} className="grid gap-2">
              <h3 className="text-xs font-medium text-muted-foreground">{part}</h3>
              <div className="flex flex-wrap gap-2">
                {list.map((slot) => (
                  <Button
                    key={slot.startsAt}
                    type="button"
                    size="sm"
                    variant={slot.startsAt === value ? "default" : "outline"}
                    aria-pressed={slot.startsAt === value}
                    disabled={!onSelect}
                    onClick={() => onSelect?.(slot)}
                    className="tabular-nums"
                  >
                    {slot.start}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No free times this day. Try another day.
        </p>
      )}
      {data ? (
        <p className="text-xs text-muted-foreground">Times are the shop&apos;s local time ({data.timeZone}).</p>
      ) : null}
    </div>
  );
}
