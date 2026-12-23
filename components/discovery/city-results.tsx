"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ListChecks, MapPin, Sparkles } from "lucide-react";
import { api, formatPrice, useApi, type ShopSort, qk } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CategoryChips, CitySelect, ServiceSelect, isLive, selectClass } from "./city-fields";
import { CategoryIcon, EmptyState, ErrorState } from "./states";
import { ShopGridSkeleton, ShopResultCard, groupByShop, type ShopEntry } from "./shop-result-card";

const DEFAULT_CATEGORIES = ["Hair", "Nails", "Skin", "Massage", "Brows"];
const SORTS: [ShopSort, string][] = [
  ["recommended", "Recommended"],
  ["price", "Lowest price"],
  ["earliest", "Earliest available"],
];

/** Find a shop in one city: services there, then the shops offering one, sorted. */
export function CityResults({ cityId }: { cityId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const cities = useApi(qk.cities(), api.catalog.cities);
  const categoriesReq = useApi(qk.categories(), api.catalog.categories);
  const categories = categoriesReq.data ?? DEFAULT_CATEGORIES;
  const services = useApi(qk.cityServices(cityId), () => api.discovery.cityServices(cityId));

  const svcParam = params.get("service") ?? "";
  const sortParam = params.get("sort");
  const sort: ShopSort = SORTS.some(([k]) => k === sortParam) ? (sortParam as ShopSort) : "recommended";
  const service = services.data?.find((s) => s.id === svcParam) ?? null;
  // Until services load, trust the URL so the right request starts at once.
  const svc = services.data ? (service?.id ?? "") : svcParam;
  const catParam = params.get("category") ?? "All";
  const cat = service ? service.category : categories.includes(catParam) ? catParam : "All";

  const shops = useApi(
    qk.cityShops(cityId, svc, sort),
    () => api.discovery.cityShops(cityId, { service: svc, sort }),
    { enabled: Boolean(svc) }
  );
  const offers = useApi(qk.cityOffers(cityId), () => api.discovery.cityOffers(cityId), { enabled: !svc });

  const city = cities.data?.find((c) => c.id === cityId);
  const cityName = city?.name ?? cityId;
  const cityCats = categories.filter((c) => (services.data ?? []).some((s) => s.category === c));
  const comingSoon = (cities.data ?? []).filter((c) => !isLive(c));

  function update(next: { service?: string; category?: string; sort?: string }) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (!v || (k === "category" && v === "All") || (k === "sort" && v === "recommended")) q.delete(k);
      else q.set(k, v);
    }
    if (q.get("service")) q.delete("category");
    const qs = q.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  function changeCity(id: string) {
    const q = new URLSearchParams(params.toString());
    const qs = q.toString();
    router.push(`/explore/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`);
  }

  // Without a service: one entry per shop from all city offers, filtered by category and sorted here.
  const entries: ShopEntry[] | null = (() => {
    if (svc) {
      return shops.data ? shops.data.map((card) => ({ shop: card, offers: [card.offer], from: card.offer.priceCents, nextFree: card.nextFree })) : null;
    }
    if (!offers.data) return null;
    const filtered = cat === "All" ? offers.data : offers.data.filter((o) => o.offer.category === cat);
    const list = groupByShop(filtered);
    const when = (e: ShopEntry) => e.nextFree?.startsAt ?? "9999";
    if (sort === "price") list.sort((a, b) => a.from - b.from || when(a).localeCompare(when(b)));
    else list.sort((a, b) => when(a).localeCompare(when(b)) || a.from - b.from);
    return list;
  })();

  const listReq = svc ? shops : offers;
  const prices = svc && entries ? entries.map((e) => e.from) : [];

  if (cities.data && !city) {
    return (
      <Wrap>
        <EmptyState
          icon={<MapPin className="size-5" aria-hidden="true" />}
          title="We don't know this city"
          description="Pick one of the cities where Morrow is live."
          action={<Link href="/explore" className={buttonVariants()}>Choose a city</Link>}
        />
      </Wrap>
    );
  }
  if (city && !isLive(city)) {
    return (
      <Wrap>
        <EmptyState
          icon={<MapPin className="size-5" aria-hidden="true" />}
          title={`Morrow is coming soon to ${city.name}`}
          description="Shops there are signing up right now. In the meantime, book in a city that's already live."
          action={<Link href="/explore" className={buttonVariants()}>Choose another city</Link>}
        />
      </Wrap>
    );
  }

  return (
    <Wrap>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <Link href={`/explore?city=${encodeURIComponent(cityId)}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Discover
        </Link>
      </nav>

      <header className="max-w-3xl">
        <p className="text-sm font-medium text-muted-foreground">Find a shop · {cityName}</p>
        <h1 className="mt-1 editorial text-3xl sm:text-4xl">
          {service ? `${service.name} in ${cityName}` : cat !== "All" ? `${cat} in ${cityName}` : `Shops in ${cityName}`}
        </h1>
        <p className="mt-3 text-muted-foreground">
          {service ? (
            <>
              {entries ? `${entries.length} ${entries.length === 1 ? "shop offers" : "shops offer"} ${service.name.toLowerCase()}` : `Shops offering ${service.name.toLowerCase()}`}
              {prices.length > 1 ? `, from ${formatPrice(Math.min(...prices))} to ${formatPrice(Math.max(...prices))}` : ""}. {service.description}
            </>
          ) : (
            "Pick a treatment to compare prices and the next free time at each shop."
          )}
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-4 rounded-2xl border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_1.5fr_1fr]">
          <label className="relative block">
            <span className="sr-only">City</span>
            <MapPin className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            {cities.data ? (
              <CitySelect id="rs-city" cities={cities.data} value={cityId} onChange={changeCity} className="pl-8" aria-label="City" />
            ) : (
              <Skeleton className="h-9" />
            )}
          </label>
          <label className="relative block">
            <span className="sr-only">Treatment</span>
            <Sparkles className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <ServiceSelect
              id="rs-svc"
              services={services.data ?? []}
              categories={categories}
              category={cat}
              value={svc}
              onChange={(id) => update({ service: id })}
              anyLabel={cat === "All" ? "Any treatment" : `Any ${cat.toLowerCase()} treatment`}
              className="pl-8"
              aria-label="Treatment"
              disabled={!services.data}
            />
          </label>
          <label className="relative block">
            <span className="sr-only">Sort by</span>
            <ListChecks className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <select
              id="rs-sort"
              aria-label="Sort by"
              className={cn(selectClass, "pl-8")}
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
            >
              {SORTS.map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {cityCats.length ? (
          <CategoryChips
            categories={cityCats}
            value={cat}
            onChange={(c) => update({ category: c, service: "" })}
          />
        ) : null}
      </div>

      {services.error ? <ErrorState className="mt-6" error={services.error} onRetry={services.reload} /> : null}

      <div className="mt-6 mb-3 flex items-center justify-between text-sm">
        <span aria-live="polite" className="font-medium">
          {entries ? `${entries.length} ${entries.length === 1 ? "shop" : "shops"}` : ""}
        </span>
        <span className="text-muted-foreground">All prices include 19% VAT</span>
      </div>

      {listReq.error ? (
        <ErrorState
          error={listReq.error}
          onRetry={listReq.reload}
          notFound={{
            title: "We don't know this city",
            description: "Pick one of the cities where Morrow is live.",
            action: <Link href="/explore" className={buttonVariants()}>Choose a city</Link>,
          }}
        />
      ) : !entries ? (
        <ShopGridSkeleton count={6} />
      ) : entries.length ? (
        <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", listReq.isLoading && "opacity-60 transition-opacity")} aria-busy={listReq.isLoading}>
          {entries.map((entry) => (
            <ShopResultCard key={`${entry.shop.id}-${entry.offers[0]?.id}`} entry={entry} service={Boolean(svc)} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<CategoryIcon category={cat} className="size-5" />}
          title={`No shop in ${cityName} offers this yet`}
          description="Try another treatment, or a neighbouring category."
          action={
            svc || cat !== "All" ? (
              <Button variant="outline" onClick={() => update({ service: "", category: "All" })}>
                See every shop in {cityName}
              </Button>
            ) : undefined
          }
        />
      )}

      {comingSoon.length ? (
        <p className="mt-8 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          Coming soon: {comingSoon.map((c) => c.name).join(", ")}.
        </p>
      ) : null}
    </Wrap>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">{children}</div>;
}
