"use client";

import { useEffect, useRef } from "react";

import type { BlockedView, ShopBooking, StaffView } from "@/lib/api";
import { cn } from "@/lib/utils";

import { dayKeyOf, fromMinutes, isOpenStatus, statusLabel, toMinutes } from "./utils";

const PX = 1.2; // pixels per minute

export function Timeline({
  date,
  today,
  nowMinutes,
  staff,
  bookings,
  blocked,
  onOpen,
}: {
  date: string;
  today: string;
  nowMinutes: number;
  staff: StaffView[];
  bookings: ShopBooking[];
  blocked: BlockedView[];
  onOpen: (booking: ShopBooking) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dayKey = dayKeyOf(date);
  const hoursOf = (s: StaffView) => s.hours.find((h) => h.day === dayKey);

  // The grid spans the team's hours that day, at least 09:00–19:00.
  let open = 9 * 60;
  let close = 19 * 60;
  for (const s of staff) {
    const h = hoursOf(s);
    if (!h) continue;
    open = Math.min(open, Math.floor(toMinutes(h.starts) / 60) * 60);
    close = Math.max(close, Math.ceil(toMinutes(h.ends) / 60) * 60);
  }
  for (const b of bookings) {
    open = Math.min(open, Math.floor(toMinutes(b.start) / 60) * 60);
    close = Math.max(close, Math.ceil(toMinutes(b.end) / 60) * 60);
  }
  const height = (close - open) * PX;
  const hours = Array.from({ length: (close - open) / 60 }, (_, i) => open + i * 60);
  const showNow = date === today && nowMinutes >= open && nowMinutes <= close;

  useEffect(() => {
    const el = scrollRef.current;
    if (el && date === today) el.scrollTop = Math.max(0, (nowMinutes - open - 60) * PX);
    // Only on day change: keep the user's scroll otherwise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const blockedFor = (staffId: number) =>
    blocked.filter((b) => b.date === date && (b.staffId === null || b.staffId === staffId));

  return (
    <div ref={scrollRef} className="max-h-[640px] overflow-auto">
      <div
        className="grid min-w-full"
        style={{ gridTemplateColumns: `56px repeat(${Math.max(1, staff.length)}, minmax(150px, 1fr))` }}
      >
        <div className="sticky top-0 z-20 border-b border-border bg-card" aria-hidden="true" />
        {staff.map((s) => {
          const h = hoursOf(s);
          return (
            <div
              key={s.id}
              className="sticky top-0 z-20 flex items-center gap-2 border-b border-l border-border bg-card px-2 py-2"
            >
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              >
                {s.name.slice(0, 1)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{s.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {h ? `${h.starts}–${h.ends}` : "Day off"}
                </span>
              </span>
            </div>
          );
        })}

        <div className="relative" style={{ height }} aria-hidden="true">
          {hours.map((m) => (
            <div
              key={m}
              className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground first:translate-y-0"
              style={{ top: (m - open) * PX }}
            >
              {fromMinutes(m)}
            </div>
          ))}
        </div>

        {staff.map((s) => {
          const h = hoursOf(s);
          const mine = bookings.filter((b) => b.staff.id === s.id);
          const starts = h ? toMinutes(h.starts) : close;
          const ends = h ? toMinutes(h.ends) : close;
          return (
            <div
              key={s.id}
              role="list"
              aria-label={s.name}
              className="relative border-l border-border"
              style={{ height }}
            >
              {hours.map((m) => (
                <div
                  key={m}
                  className="absolute inset-x-0 border-t border-border/60"
                  style={{ top: (m - open) * PX }}
                  aria-hidden="true"
                />
              ))}
              {starts > open ? (
                <Shade top={0} height={(starts - open) * PX} label={h ? undefined : "Day off"} />
              ) : null}
              {h && ends < close ? <Shade top={(ends - open) * PX} height={(close - ends) * PX} /> : null}
              {h?.breakStarts && h.breakEnds ? (
                <Shade
                  top={(toMinutes(h.breakStarts) - open) * PX}
                  height={(toMinutes(h.breakEnds) - toMinutes(h.breakStarts)) * PX}
                  label="Break"
                />
              ) : null}
              {blockedFor(s.id).map((b) => {
                const from = b.starts ? toMinutes(b.starts) : open;
                const to = b.ends ? toMinutes(b.ends) : close;
                return (
                  <Shade
                    key={b.id}
                    top={(from - open) * PX}
                    height={(to - from) * PX}
                    label={b.label}
                    striped
                  />
                );
              })}
              {mine.map((b) => {
                const from = toMinutes(b.start);
                const to = toMinutes(b.end);
                const closed = !isOpenStatus(b.status);
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="listitem"
                    onClick={() => onOpen(b)}
                    aria-label={`${b.start}, ${b.customer.name}, ${b.items.map((i) => i.name).join(" + ")}, ${statusLabel(b.status)}`}
                    className={cn(
                      "absolute inset-x-1 z-10 flex flex-col overflow-hidden rounded-xl border-l-4 bg-card px-2 py-1 text-left text-xs shadow-sm ring-1 ring-foreground/10 transition hover:ring-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                      closed && "opacity-55 line-through decoration-muted-foreground",
                      b.status === "in-service" && "bg-primary/10",
                      b.status === "completed" && "bg-muted"
                    )}
                    style={{
                      top: (from - open) * PX + 1,
                      height: Math.max(28, (to - from) * PX - 2),
                      borderLeftColor: s.color,
                    }}
                  >
                    <span className="tabular-nums text-muted-foreground">
                      {b.start}–{b.end}
                    </span>
                    <span className="truncate font-medium text-foreground">{b.customer.name}</span>
                    <span className="truncate text-muted-foreground">
                      {b.items.map((i) => i.name).join(" + ")} · {statusLabel(b.status)}
                    </span>
                  </button>
                );
              })}
              {showNow ? (
                <div
                  className="absolute inset-x-0 z-10 border-t-2 border-destructive"
                  style={{ top: (nowMinutes - open) * PX }}
                  aria-hidden="true"
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Shade({
  top,
  height,
  label,
  striped,
}: {
  top: number;
  height: number;
  label?: string;
  striped?: boolean;
}) {
  if (height <= 0) return null;
  return (
    <div
      className={cn(
        "absolute inset-x-0 flex items-start justify-center overflow-hidden bg-muted/70 pt-1 text-[11px] text-muted-foreground",
        striped &&
          "bg-[repeating-linear-gradient(135deg,var(--muted)_0_6px,transparent_6px_12px)]"
      )}
      style={{ top, height }}
      title={label}
    >
      {label ? <span className="truncate px-1">{label}</span> : null}
    </div>
  );
}
