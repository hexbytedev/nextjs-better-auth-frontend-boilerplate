"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import { api, formatDate, useApi, qk } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  LoadingRows,
  PageError,
  PageHead,
  SHOP_STATUSES,
  STATUS_SHORT,
  StatusPill,
  selectClass,
} from "./shared";

export function ShopsList({
  initialCity = "",
  initialStatus = "",
  initialQuery = "",
}: {
  initialCity?: string;
  initialStatus?: string;
  initialQuery?: string;
}) {
  const router = useRouter();
  const [city, setCity] = useState(initialCity);
  const [status, setStatus] = useState(initialStatus);
  const [query, setQuery] = useState(initialQuery);
  const [q, setQ] = useState(initialQuery.trim());

  // Debounce the search box before it reaches the API.
  useEffect(() => {
    const id = setTimeout(() => setQ(query.trim()), 300);
    return () => clearTimeout(id);
  }, [query]);

  // Keep the filters in the URL so a reload or a shared link keeps them.
  useEffect(() => {
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (status) params.set("status", status);
    if (q) params.set("q", q);
    const search = params.toString();
    router.replace(search ? `/platform/shops?${search}` : "/platform/shops", { scroll: false });
  }, [city, status, q, router]);

  const cities = useApi(qk.cities(), api.catalog.cities);
  // City and search go to the API; the status tabs filter that result, so
  // each tab can show its count.
  const shops = useApi(
    qk.platformShops(city, q),
    () => api.platform.shops({ city: city || undefined, q: q || undefined })
  );

  const cityName = useMemo(
    () => new Map((cities.data ?? []).map((c) => [c.id, c.name])),
    [cities.data]
  );

  const all = shops.data ?? [];
  const counts = new Map<string, number>();
  for (const shop of all) counts.set(shop.status, (counts.get(shop.status) ?? 0) + 1);
  const list = status ? all.filter((s) => s.status === status) : all;
  const filtered = Boolean(city || status || q);

  function clearFilters() {
    setCity("");
    setStatus("");
    setQuery("");
    setQ("");
  }

  if (shops.error) {
    return (
      <div className="space-y-6">
        <PageHead title="Shops" />
        <PageError error={shops.error} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHead
        title="Shops"
        sub="Every vendor on the marketplace: review applications, tick the onboarding checks, approve, take a shop live or pause a listing."
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <label htmlFor="shops-q" className="sr-only">
            Search shops
          </label>
          <Input
            id="shops-q"
            type="search"
            placeholder="Shop, reference or district"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <label htmlFor="shops-city" className="sr-only">
          City
        </label>
        <select
          id="shops-city"
          className={selectClass}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        >
          <option value="">All cities</option>
          {(cities.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.status === "live" ? "" : " (coming soon)"}
            </option>
          ))}
        </select>
      </div>

      <div role="group" aria-label="Status" className="flex flex-wrap gap-1">
        {["", ...SHOP_STATUSES].map((key) => (
          <button
            key={key || "all"}
            type="button"
            aria-pressed={status === key}
            onClick={() => setStatus(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-sm font-medium transition-colors",
              status === key
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {key ? STATUS_SHORT[key] : "All"}
            <span className="rounded-full bg-background/70 px-1.5 text-xs tabular-nums">
              {key ? (counts.get(key) ?? 0) : all.length}
            </span>
          </button>
        ))}
      </div>

      <Card>
        <CardContent>
          {shops.isLoading && !shops.data ? (
            <LoadingRows rows={6} label="Loading shops" />
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Search className="size-6 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">
                {filtered ? "No shops match these filters" : "No shops yet"}
              </p>
              {filtered ? (
                <Button size="sm" variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto" aria-busy={shops.isLoading}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">Shop</th>
                    <th scope="col" className="py-2 pr-4 font-medium">City</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Categories</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Applied</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                    <th scope="col" className="py-2 font-medium">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((shop) => (
                    <tr key={shop.id} className="group border-b last:border-0 hover:bg-muted/40">
                      <td className="py-2.5 pr-4">
                        <Link
                          href={`/platform/shops/${shop.id}`}
                          className="font-medium underline-offset-4 group-hover:underline"
                        >
                          {shop.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {shop.owner?.name} · {shop.reference}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4">
                        {cityName.get(shop.cityId) ?? shop.cityId}
                        <div className="text-xs text-muted-foreground">{shop.district}</div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {(shop.categories ?? []).map((c) => (
                            <span key={c} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                              {c}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums">
                        {formatDate(shop.createdAt)}
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusPill status={shop.status} />
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          href={`/platform/shops/${shop.id}`}
                          aria-label={`Open ${shop.name}`}
                          className="inline-flex text-muted-foreground hover:text-foreground"
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
