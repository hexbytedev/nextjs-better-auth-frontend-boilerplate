"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CircleCheck, Loader2 } from "lucide-react";
import { api, ApiError, formatPrice, qk, useApi, type CustomerBooking, type ShopPage } from "@/lib/api";
import { useAuth } from "@/components/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDuration } from "@/components/discovery/dates";
import { MAX_OFFERS } from "@/components/discovery/shop-profile";
import { ErrorState, SignInPrompt, useCurrentPath } from "@/components/discovery/states";
import { addDays, formatDayFull, todayIn } from "@/components/studio/calendar/utils";
import { cn } from "@/lib/utils";
import { newClientToken } from "./client-token";
import { SlotPicker } from "./slot-picker";

export function BookFlow({ shopId }: { shopId: string }) {
  const { data: shop, error, reload } = useApi(qk.shop(shopId), () => api.discovery.shop(shopId));
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Link href={`/shops/${shopId}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to the shop
      </Link>
      {error && !shop ? (
        <ErrorState error={error} onRetry={reload} notFound={{ title: "This shop isn't available", description: "It may not be taking bookings right now." }} />
      ) : !shop || String(shop.id) !== shopId ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Steps shop={shop} />
      )}
    </div>
  );
}

/** The choices live in the address, so signing in on the way keeps them. */
function Steps({ shop }: { shop: ShopPage }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const here = useCurrentPath();
  const { isSignedIn, isLoaded } = useAuth();
  const [done, setDone] = useState<CustomerBooking | null>(null);
  const [taken, setTaken] = useState<string | null>(null);

  const offers = (params.get("offers") ?? "")
    .split(",")
    .map(Number)
    .filter((id) => shop.menu.some((m) => m.id === id))
    .slice(0, MAX_OFFERS);
  const staff = Number(params.get("staff")) || undefined;
  const startsAt = params.get("startsAt") ?? undefined;
  const items = shop.menu.filter((m) => offers.includes(m.id));
  const total = items.reduce((sum, m) => sum + m.priceCents, 0);
  const minutes = items.reduce((sum, m) => sum + m.durationMinutes, 0);

  function update(next: Record<string, string | undefined>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    router.replace(`${pathname}?${q}`, { scroll: false });
  }

  const team = useApi(
    [...qk.shop(shop.id), "team", offers.join(",")],
    () => api.discovery.team(shop.id, offers),
    { enabled: offers.length > 0 }
  );

  const today = todayIn(shop.timeZone);
  const minDate = shop.sameDayBookings ? today : addDays(today, 1);

  if (done) return <Success booking={done} />;

  if (!shop.onlineBookings) {
    return <p role="status">{shop.name} isn&apos;t taking online bookings right now. Please call them.</p>;
  }

  return (
    <div className="grid gap-6">
      <h1 className="editorial text-4xl sm:text-5xl">Book at {shop.name}</h1>

      <Card>
        <CardHeader>
          <CardTitle>1. Services</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {shop.menu.map((m) => {
            const on = offers.includes(m.id);
            return (
              <label key={m.id} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2 text-sm", on && "border-primary bg-primary/5")}>
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={on}
                  disabled={!on && offers.length >= MAX_OFFERS}
                  onChange={() => {
                    const next = on ? offers.filter((id) => id !== m.id) : [...offers, m.id];
                    update({ offers: next.join(",") || undefined, staff: undefined, startsAt: undefined });
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{m.name}</span>
                  <span className="text-xs text-muted-foreground">{formatDuration(m.durationMinutes)}</span>
                </span>
                <span className="tabular-nums">{formatPrice(m.priceCents, m.currency)}</span>
              </label>
            );
          })}
        </CardContent>
      </Card>

      {offers.length ? (
        <Card>
          <CardHeader>
            <CardTitle>2. Date and time</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {taken ? <p role="alert" className="text-sm text-destructive">{taken}</p> : null}
            {team.data && !team.data.length ? (
              <p role="status" className="text-sm">
                Nobody here can do all of these in one visit. Book them separately.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Specialist">
                  {[{ id: 0, name: "Anyone free" }, ...(team.data ?? [])].map((t) => (
                    <Button
                      key={t.id}
                      type="button"
                      size="sm"
                      variant={(staff ?? 0) === t.id ? "default" : "outline"}
                      aria-pressed={(staff ?? 0) === t.id}
                      onClick={() => update({ staff: t.id ? String(t.id) : undefined, startsAt: undefined })}
                    >
                      {t.name}
                    </Button>
                  ))}
                </div>
                <SlotPicker
                  queryKey={(from) => qk.slots(shop.id, offers, from, 7, staff)}
                  load={(from, days) => api.discovery.slots(shop.id, { offers, date: from, days, staff })}
                  minDate={minDate}
                  maxDate={addDays(today, shop.horizonDays)}
                  value={startsAt}
                  onSelect={(slot) => {
                    setTaken(null);
                    update({ startsAt: slot.startsAt });
                  }}
                />
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {offers.length && startsAt ? (
        <Card>
          <CardHeader>
            <CardTitle>3. Review</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <dl className="grid gap-2 text-sm">
              <Row label="When">
                {formatDayFull(new Intl.DateTimeFormat("en-CA", { timeZone: shop.timeZone }).format(new Date(startsAt)))},{" "}
                {new Intl.DateTimeFormat("de-DE", { timeZone: shop.timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(startsAt))}
              </Row>
              <Row label="With">{team.data?.find((t) => t.id === staff)?.name ?? "Anyone free"}</Row>
              <Row label="Services">{items.map((m) => m.name).join(" + ")} · {formatDuration(minutes)}</Row>
              <Row label="Total incl. VAT">
                <strong>{formatPrice(total)}</strong>, paid at the shop
              </Row>
            </dl>
            {!isLoaded ? (
              <Skeleton className="h-10 w-full" />
            ) : isSignedIn ? (
              <Confirm
                key={`${offers.join()}-${staff}-${startsAt}`}
                shop={shop}
                offers={offers}
                staff={staff}
                startsAt={startsAt}
                onBooked={setDone}
                onTaken={(message) => {
                  setTaken(message);
                  update({ startsAt: undefined });
                }}
              />
            ) : (
              <SignInPrompt callbackURL={here} message="Sign in or create an account to confirm. Your choices stay." />
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Confirm({
  shop,
  offers,
  staff,
  startsAt,
  onBooked,
  onTaken,
}: {
  shop: ShopPage;
  offers: number[];
  staff?: number;
  startsAt: string;
  onBooked: (booking: CustomerBooking) => void;
  onTaken: (message: string) => void;
}) {
  // One token per choice (the component is keyed on it), so a retry books once.
  const [clientToken] = useState(newClientToken);
  const me = useApi(qk.me(), api.me.get);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsName = me.data ? !me.data.name : false;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!me.data) return;
    setBusy(true);
    setError(null);
    try {
      if (needsName) {
        await api.me.updateProfile({
          name: name.trim(),
          mobile: me.data.mobile,
          homeCityId: me.data.homeCityId ?? shop.cityId,
        });
      }
      onBooked(
        await api.me.book({
          shopId: shop.id,
          offerIds: offers,
          staffId: staff,
          startsAt,
          note: note.trim() || undefined,
          clientToken,
        })
      );
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "The booking failed. Please try again.";
      if (err instanceof ApiError && err.status === 409 && /free|booked|soon/.test(message)) onTaken(message);
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  if (me.error && !me.data) return <ErrorState error={me.error} onRetry={me.reload} />;

  return (
    <form onSubmit={submit} className="grid gap-3">
      {needsName ? (
        <div className="grid gap-1.5">
          <Label htmlFor="bk-name">Your name</Label>
          <Input id="bk-name" required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <p className="text-xs text-muted-foreground">The shop needs it for your visit.</p>
        </div>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="bk-note">Note for the shop (optional)</Label>
        <Textarea id="bk-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="lg" disabled={busy || !me.data}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Confirm booking
      </Button>
    </form>
  );
}

function Success({ booking }: { booking: CustomerBooking }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card px-6 py-12 text-center" role="status">
      <CircleCheck className="size-10 text-primary" aria-hidden="true" />
      <h1 className="editorial text-2xl">You&apos;re booked</h1>
      <p className="text-muted-foreground">
        {formatDayFull(booking.date)}, {booking.start} at {booking.shop.name} with {booking.staff.name}.
      </p>
      <p className="text-sm text-muted-foreground">
        {formatPrice(booking.totalCents, booking.currency)} incl. VAT, paid at the shop.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href={`/bookings/${booking.id}`} className={buttonVariants()}>View visit</Link>
        <Link href="/explore" className={buttonVariants({ variant: "outline" })}>Keep exploring</Link>
      </div>
    </div>
  );
}
