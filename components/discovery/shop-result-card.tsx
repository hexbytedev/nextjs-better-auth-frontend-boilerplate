import Link from "next/link";
import { CalendarClock, MapPin } from "lucide-react";
import { formatPrice, type FreeTime, type MenuItem, type ShopCard } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CategoryLabel } from "./states";
import { formatDuration, relDay } from "./dates";

/** One shop with all the offers of it that matched (from a list of ShopCards). */
export interface ShopEntry {
  shop: ShopCard;
  offers: MenuItem[];
  /** Lowest price among the offers, in cents. */
  from: number;
  nextFree: FreeTime | null;
}

function earlier(a: FreeTime | null, b: FreeTime | null): FreeTime | null {
  if (!a) return b;
  if (!b) return a;
  return a.startsAt <= b.startsAt ? a : b;
}

/** Group one-card-per-offer results (CityOffers) into one entry per shop, keeping order. */
export function groupByShop(cards: ShopCard[]): ShopEntry[] {
  const byId = new Map<number, ShopEntry>();
  for (const card of cards) {
    const entry = byId.get(card.id);
    if (entry) {
      entry.offers.push(card.offer);
      entry.from = Math.min(entry.from, card.offer.priceCents);
      entry.nextFree = earlier(entry.nextFree, card.nextFree);
    } else {
      byId.set(card.id, { shop: card, offers: [card.offer], from: card.offer.priceCents, nextFree: card.nextFree });
    }
  }
  return [...byId.values()];
}

export function nextFreeLabel(free: FreeTime | null): string {
  return free ? `${relDay(free.date)}, ${free.start}` : "No openings soon";
}

export function bookHref(shopId: number, offerIds: number[] = []): string {
  return offerIds.length ? `/shops/${shopId}/book?offers=${offerIds.join(",")}` : `/shops/${shopId}/book`;
}

/**
 * A shop in a result list. With `service` set the card shows that one offer
 * (price and duration); otherwise how many treatments match and the lowest price.
 */
export function ShopResultCard({ entry, service }: { entry: ShopEntry; service?: boolean }) {
  const { shop, offers, from, nextFree } = entry;
  const single = service ? offers[0] : null;
  const href = `/shops/${shop.id}${single ? `?service=${single.id}` : ""}`;
  const categories = [...new Set(offers.map((o) => o.category))];

  return (
    <article className="flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-lg font-medium leading-tight">
            <Link href={href} className="hover:underline underline-offset-4">
              {shop.name}
            </Link>
          </h3>
          {shop.tagline ? <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{shop.tagline}</p> : null}
        </div>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {shop.district || shop.city}
        </span>
      </div>

      {!single && categories.length ? (
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <CategoryLabel key={c} category={c} />
          ))}
        </div>
      ) : null}

      <div className="flex items-end justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
        {single ? (
          <>
            <span className="min-w-0">
              <strong className="block truncate text-sm font-medium">{single.name}</strong>
              <span className="text-xs text-muted-foreground">{formatDuration(single.durationMinutes)}</span>
            </span>
            <span className="text-right">
              <strong className="block font-heading text-lg tabular-nums">{formatPrice(single.priceCents)}</strong>
              <small className="text-xs text-muted-foreground">incl. VAT</small>
            </span>
          </>
        ) : (
          <>
            <span className="min-w-0">
              <strong className="block text-sm font-medium">
                {offers.length} {offers.length === 1 ? "treatment" : "treatments"}
              </strong>
              <span className="text-xs text-muted-foreground">
                {categories[0]}
                {categories.length > 1 ? " and more" : ""}
              </span>
            </span>
            <span className="text-right">
              <small className="block text-xs text-muted-foreground">from</small>
              <strong className="font-heading text-lg tabular-nums">{formatPrice(from)}</strong>
            </span>
          </>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <span className={cn("flex items-center gap-2 text-sm", !nextFree && "text-muted-foreground")}>
          <CalendarClock className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>
            <small className="block text-xs text-muted-foreground">Next free</small>
            {nextFreeLabel(nextFree)}
          </span>
        </span>
        <span className="flex gap-2">
          <Link href={href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            View shop
          </Link>
          <Link
            href={bookHref(shop.id, single ? [single.id] : [])}
            className={buttonVariants({ size: "sm" })}
            aria-label={`Book ${single ? `${single.name} ` : ""}at ${shop.name}`}
          >
            Book
          </Link>
        </span>
      </div>
    </article>
  );
}

export function ShopCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5" aria-hidden="true">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-14 w-full" />
      <div className="flex justify-between">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-32" />
      </div>
    </div>
  );
}

export function ShopGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading shops">
      {Array.from({ length: count }, (_, i) => (
        <ShopCardSkeleton key={i} />
      ))}
    </div>
  );
}
