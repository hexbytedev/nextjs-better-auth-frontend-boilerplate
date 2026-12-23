"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CreditCard, MapPin, Search, Sparkles, CalendarCheck } from "lucide-react";
import { api, formatPrice, useApi, type CatalogService, type City, qk } from "@/lib/api";
import { useAuth } from "@/components/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryChips, CitySelect, ServiceSelect, isLive } from "./city-fields";
import { CategoryIcon, EmptyState, ErrorState } from "./states";
import { ShopGridSkeleton, ShopResultCard, groupByShop, type ShopEntry } from "./shop-result-card";

const DEFAULT_CATEGORIES = ["Hair", "Nails", "Skin", "Massage", "Brows"];

/** Home of discovery: pick a city and a treatment, see popular services and shops there. */
export function ExploreHome() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();
  const firstName = typeof user?.name === "string" ? user.name.split(" ")[0] : "";

  const cities = useApi(qk.cities(), api.catalog.cities);
  const categoriesReq = useApi(qk.categories(), api.catalog.categories);
  const categories = categoriesReq.data ?? DEFAULT_CATEGORIES;

  const liveCities = (cities.data ?? []).filter(isLive);
  const wanted = params.get("city");
  const cityId = liveCities.find((c) => c.id === wanted)?.id ?? liveCities[0]?.id ?? "";
  const city = liveCities.find((c) => c.id === cityId);

  if (cities.error) {
    return (
      <Page>
        <ErrorState error={cities.error} onRetry={cities.reload} />
      </Page>
    );
  }
  if (cities.isLoading && !cities.data) {
    return (
      <Page>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="mt-4 h-48 w-full" />
        <div className="mt-10">
          <ShopGridSkeleton />
        </div>
      </Page>
    );
  }
  if (!city) {
    return (
      <Page>
        <EmptyState
          icon={<MapPin className="size-5" aria-hidden="true" />}
          title="Morrow isn't live in any city yet"
          description="We're onboarding shops right now. Check back soon."
        />
      </Page>
    );
  }

  return (
    <Page>
      <CityView
        key={city.id}
        city={city}
        cities={cities.data ?? []}
        categories={categories}
        firstName={firstName}
        onCity={(id) => router.replace(`/explore?city=${encodeURIComponent(id)}`, { scroll: false })}
      />
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">{children}</div>;
}

function CityView({
  city,
  cities,
  categories,
  firstName,
  onCity,
}: {
  city: City;
  cities: City[];
  categories: string[];
  firstName: string;
  onCity: (cityId: string) => void;
}) {
  const router = useRouter();
  const services = useApi(qk.cityServices(city.id), () => api.discovery.cityServices(city.id));
  const offers = useApi(qk.cityOffers(city.id), () => api.discovery.cityOffers(city.id));
  const [cat, setCat] = useState("All");
  const [svc, setSvc] = useState("");

  const cityCats = categories.filter((c) => (services.data ?? []).some((s) => s.category === c));
  const shops = useMemo(() => groupByShop(offers.data ?? []), [offers.data]);

  // Per catalog service: lowest price and how many shops offer it.
  const stats = useMemo(() => {
    const map = new Map<string, { from: number; shops: Set<number> }>();
    for (const card of offers.data ?? []) {
      const s = map.get(card.offer.catalogServiceId) ?? { from: Infinity, shops: new Set<number>() };
      s.from = Math.min(s.from, card.offer.priceCents);
      s.shops.add(card.id);
      map.set(card.offer.catalogServiceId, s);
    }
    return map;
  }, [offers.data]);

  const matchCount = svc
    ? (stats.get(svc)?.shops.size ?? 0)
    : cat === "All"
      ? shops.length
      : shops.filter((e) => e.offers.some((o) => o.category === cat)).length;

  const popular = (services.data ?? [])
    .filter((s) => s.popular)
    .sort((a, b) => (stats.get(b.id)?.shops.size ?? 0) - (stats.get(a.id)?.shops.size ?? 0))
    .slice(0, 8);
  const featured = [...shops]
    .sort((a, b) => (a.nextFree?.startsAt ?? "9999").localeCompare(b.nextFree?.startsAt ?? "9999"))
    .slice(0, 3);

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (svc) q.set("service", svc);
    else if (cat !== "All") q.set("category", cat);
    const qs = q.toString();
    router.push(`/explore/${city.id}${qs ? `?${qs}` : ""}`);
  }

  function pickCategory(c: string) {
    setCat(c);
    const current = services.data?.find((s) => s.id === svc);
    if (c === "All" || (current && current.category !== c)) setSvc("");
  }

  const loadingCounts = offers.isLoading && !offers.data;

  return (
    <>
      <section aria-labelledby="hero-title" className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Hair · Nails · Skin · Massage · Brows</p>
          <h1 id="hero-title" className="mt-2 editorial text-5xl sm:text-7xl">
            {firstName ? `Hi ${firstName}, find your shop.` : "Find your shop."}
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Compare independent salons and studios in {city.name}: real prices including VAT, live
            availability, and booking in under a minute.
          </p>
        </div>

        <form
          onSubmit={submit}
          aria-label="Find a shop"
          className="flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="fd-city" className="text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" /> City
              </Label>
              <CitySelect id="fd-city" cities={cities} value={city.id} onChange={onCity} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="fd-svc" className="text-muted-foreground">
                <Sparkles className="size-3.5" aria-hidden="true" /> Treatment
              </Label>
              <ServiceSelect
                id="fd-svc"
                services={services.data ?? []}
                categories={categories}
                category={cat}
                value={svc}
                onChange={setSvc}
                disabled={!services.data}
              />
            </div>
          </div>
          {cityCats.length ? <CategoryChips categories={cityCats} value={cat} onChange={pickCategory} /> : null}
          <Button type="submit" size="lg" disabled={loadingCounts || matchCount === 0} aria-live="polite">
            <Search aria-hidden="true" />
            {loadingCounts
              ? "Finding shops…"
              : matchCount
                ? `Show ${matchCount} ${matchCount === 1 ? "shop" : "shops"} in ${city.name}`
                : "No shops for this yet"}
          </Button>
        </form>
      </section>

      <section aria-labelledby="pop-title" className="mt-14">
        <SectionHead
          eyebrow={`Popular in ${city.name}`}
          title="Compare prices across shops"
          id="pop-title"
          lead="Every price includes 19% VAT. Pick a treatment to see which shops offer it and when they're free."
          link={{ href: `/explore/${city.id}`, label: services.data ? `All ${services.data.length} treatments` : "All treatments" }}
        />
        {services.error ? (
          <ErrorState error={services.error} onRetry={services.reload} />
        ) : services.isLoading && !services.data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading treatments">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : popular.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((s) => (
              <ServiceTile key={s.id} service={s} cityId={city.id} stat={stats.get(s.id)} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="size-5" aria-hidden="true" />}
            title={`No treatments bookable in ${city.name} yet`}
            description="Shops here are still setting up their menus. Try another city."
          />
        )}
      </section>

      <section aria-labelledby="feat-title" className="mt-14">
        <SectionHead
          eyebrow="Free soon"
          title={`Shops in ${city.name}`}
          id="feat-title"
          link={{ href: `/explore/${city.id}`, label: `All shops in ${city.name}` }}
        />
        {offers.error ? (
          <ErrorState error={offers.error} onRetry={offers.reload} />
        ) : loadingCounts ? (
          <ShopGridSkeleton />
        ) : featured.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((entry: ShopEntry) => (
              <ShopResultCard key={entry.shop.id} entry={entry} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<MapPin className="size-5" aria-hidden="true" />}
            title={`No shops live in ${city.name} yet`}
            description="New shops join every week. Try another city in the meantime."
          />
        )}
      </section>

      <section aria-labelledby="care-title" className="mt-14 grid gap-8 rounded-2xl bg-muted/60 p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-sm font-medium text-muted-foreground">How Morrow works</p>
          <h2 id="care-title" className="mt-2 editorial text-3xl">
            One account, every shop.
          </h2>
        </div>
        <div className="grid gap-5">
          <Point icon={<Search className="size-4" aria-hidden="true" />} title="Compare before you book">
            Prices and the next free time at each shop, side by side. What you see is what you pay.
          </Point>
          <Point icon={<CreditCard className="size-4" aria-hidden="true" />} title="Pay at the shop">
            Prices include 19% VAT. You pay the shop after your visit.
          </Point>
          <Point icon={<CalendarCheck className="size-4" aria-hidden="true" />} title="Your visits in one place">
            Every booking, at every shop, in your account.
          </Point>
          <Link href={`/explore/${city.id}`} className={buttonVariants({ size: "lg", className: "w-fit" })}>
            <Search aria-hidden="true" /> Find a shop
          </Link>
        </div>
      </section>
    </>
  );
}

function SectionHead({
  eyebrow,
  title,
  id,
  lead,
  link,
}: {
  eyebrow: string;
  title: string;
  id: string;
  lead?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>
        <h2 id={id} className="mt-1 editorial text-2xl">
          {title}
        </h2>
        {lead ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{lead}</p> : null}
      </div>
      {link ? (
        <Link href={link.href} className={buttonVariants({ variant: "link" })}>
          {link.label} <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function ServiceTile({
  service,
  cityId,
  stat,
}: {
  service: CatalogService;
  cityId: string;
  stat?: { from: number; shops: Set<number> };
}) {
  const count = stat?.shops.size ?? 0;
  return (
    <Link
      href={`/explore/${cityId}?service=${encodeURIComponent(service.id)}`}
      className="group flex flex-col gap-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 outline-none"
    >
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CategoryIcon category={service.category} className="size-3.5" />
        {service.category}
      </span>
      <span className="font-medium">{service.name}</span>
      <span className="mt-auto flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {stat ? (
            <>
              from <strong className="text-foreground tabular-nums">{formatPrice(stat.from)}</strong>
            </>
          ) : (
            "—"
          )}
        </span>
        <span>
          {count} {count === 1 ? "shop" : "shops"}
        </span>
      </span>
    </Link>
  );
}

function Point({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background">{icon}</span>
      <div>
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
