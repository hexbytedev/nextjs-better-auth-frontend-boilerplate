"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Globe, Mail, MapPin, Phone } from "lucide-react";
import { api, formatPrice, qk, useApi, type ShopPage } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DAYS } from "@/components/studio/calendar/utils";
import { cn } from "@/lib/utils";
import { formatDuration } from "./dates";
import { bookHref } from "./shop-result-card";
import { CategoryLabel, ErrorState } from "./states";

export const MAX_OFFERS = 6;

/** A live shop: menu (pick services), team, opening hours and contact. */
export function ShopProfile({ shopId }: { shopId: string }) {
  const { data: shop, error, reload } = useApi(qk.shop(shopId), () => api.discovery.shop(shopId));
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <Link href="/explore" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden="true" /> Discover
      </Link>
      {error && !shop ? (
        <ErrorState
          error={error}
          onRetry={reload}
          notFound={{
            title: "This shop isn't available",
            description: "It may not be taking bookings on Morrow right now.",
            action: <Link href="/explore" className={buttonVariants()}>Find another shop</Link>,
          }}
        />
      ) : !shop || String(shop.id) !== shopId ? (
        <div className="grid gap-4" role="status" aria-label="Loading the shop">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <Profile shop={shop} />
      )}
    </div>
  );
}

function Profile({ shop }: { shop: ShopPage }) {
  const preset = Number(useSearchParams().get("service"));
  const [picked, setPicked] = useState<number[]>(() => (shop.menu.some((m) => m.id === preset) ? [preset] : []));
  const items = shop.menu.filter((m) => picked.includes(m.id));
  const total = items.reduce((sum, m) => sum + m.priceCents, 0);
  const minutes = items.reduce((sum, m) => sum + m.durationMinutes, 0);
  const categories = [...new Set(shop.menu.map((m) => m.category))];

  const toggle = (id: number) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <>
      <header className="grid gap-2">
        <h1 className="editorial text-4xl sm:text-5xl">{shop.name}</h1>
        {shop.tagline ? <p className="text-muted-foreground">{shop.tagline}</p> : null}
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4" aria-hidden="true" />
          {shop.street}, {shop.postcode} {shop.city} · {shop.district}
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid content-start gap-6">
          <section aria-labelledby="menu-title" className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="menu-title" className="editorial text-xl">Services</h2>
              <span className="text-xs text-muted-foreground">Up to {MAX_OFFERS} per visit · prices include VAT</span>
            </div>
            {categories.map((c) => (
              <div key={c} className="grid gap-2">
                <CategoryLabel category={c} />
                <ul className="grid gap-2">
                  {shop.menu.filter((m) => m.category === c).map((m) => {
                    const on = picked.includes(m.id);
                    return (
                      <li key={m.id}>
                        <label className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4", on && "border-primary bg-primary/5")}>
                          <input
                            type="checkbox"
                            className="mt-1 size-4 accent-[var(--primary)]"
                            checked={on}
                            disabled={!on && picked.length >= MAX_OFFERS}
                            onChange={() => toggle(m.id)}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">{m.name}</span>
                            <span className="block text-sm text-muted-foreground">
                              {formatDuration(m.durationMinutes)}
                              {m.description ? ` · ${m.description}` : ""}
                            </span>
                          </span>
                          <strong className="tabular-nums">{formatPrice(m.priceCents, m.currency)}</strong>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {!shop.menu.length ? <p className="text-sm text-muted-foreground">No services yet.</p> : null}
          </section>

          <section aria-labelledby="team-title" className="grid gap-3">
            <h2 id="team-title" className="editorial text-xl">Team</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {shop.team.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                  <span className="grid size-10 place-items-center rounded-full font-medium text-white" style={{ background: t.color }} aria-hidden="true">
                    {t.name.slice(0, 1)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{t.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t.jobTitle} · {t.skills.join(", ")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="grid content-start gap-4">
          <Card className="lg:sticky lg:top-4">
            <CardHeader>
              <CardTitle>Your visit</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              {!shop.onlineBookings ? (
                <p role="status">This shop isn&apos;t taking online bookings right now. Please call them.</p>
              ) : items.length ? (
                <>
                  <p className="flex justify-between gap-2">
                    <span>{items.length} {items.length === 1 ? "service" : "services"} · {formatDuration(minutes)}</span>
                    <strong className="tabular-nums">{formatPrice(total)}</strong>
                  </p>
                  <Link href={bookHref(shop.id, picked)} className={buttonVariants()}>Choose a time</Link>
                </>
              ) : (
                <p className="text-muted-foreground">Pick a service to see free times.</p>
              )}
              <p className="text-xs text-muted-foreground">You pay at the shop.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Opening hours</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-1 text-sm">
                {DAYS.map((d) => {
                  const h = shop.hours.find((x) => x.day === d.key);
                  return (
                    <div key={d.key} className="flex justify-between">
                      <dt>{d.long}</dt>
                      <dd className={cn("tabular-nums", !h && "text-muted-foreground")}>{h ? `${h.opens}–${h.closes}` : "Closed"}</dd>
                    </div>
                  );
                })}
              </dl>
              <ul className="mt-4 grid gap-1.5 text-sm">
                {shop.phone ? (
                  <li className="flex items-center gap-2"><Phone className="size-4" aria-hidden="true" /><a href={`tel:${shop.phone}`} className="underline underline-offset-4">{shop.phone}</a></li>
                ) : null}
                {shop.email ? (
                  <li className="flex items-center gap-2"><Mail className="size-4" aria-hidden="true" /><a href={`mailto:${shop.email}`} className="truncate underline underline-offset-4">{shop.email}</a></li>
                ) : null}
                {shop.website ? (
                  <li className="flex items-center gap-2"><Globe className="size-4" aria-hidden="true" /><a href={`https://${shop.website.replace(/^[a-z]+:\/\//i, "")}`} target="_blank" rel="noreferrer" className="truncate underline underline-offset-4">{shop.website}</a></li>
                ) : null}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
