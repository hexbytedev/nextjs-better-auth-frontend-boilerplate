"use client";

import Link from "next/link";
import { ArrowRight, Building2, FileWarning, Hourglass, PauseCircle } from "lucide-react";
import { api, useApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AuditTable } from "./audit-table";
import {
  LoadingRows,
  PageError,
  PageHead,
  SHOP_STATUSES,
  STATUS_LABEL,
  StatusPill,
} from "./shared";

const HIGHLIGHTS = [
  { status: "pending", label: "Waiting for approval", icon: Hourglass },
  { status: "action_needed", label: "Documents requested", icon: FileWarning },
  { status: "live", label: "Live shops", icon: Building2 },
  { status: "suspended", label: "Suspended", icon: PauseCircle },
] as const;

export function PlatformOverview() {
  const { data, error, isLoading: loading } = useApi(
    ["platform", "overview"],
    () => Promise.all([api.platform.shops({}), api.platform.audit()])
  );

  if (error) {
    return (
      <div className="space-y-6">
        <PageHead title="Marketplace" />
        <PageError error={error} />
      </div>
    );
  }

  const [shops, events] = data ?? [[], []];
  const counts = new Map<string, number>();
  for (const shop of shops) counts.set(shop.status, (counts.get(shop.status) ?? 0) + 1);
  const shopNames = new Map(shops.map((s) => [s.id, s.name]));
  const queue = shops
    .filter((s) => s.status === "pending" || s.status === "approved")
    .slice(0, 6);
  const liveCities = new Set(shops.filter((s) => s.status === "live").map((s) => s.cityId)).size;

  return (
    <div className="space-y-6">
      <PageHead
        eyebrow="Germany · prices incl. 19% VAT"
        title="Marketplace"
        sub="Shops by onboarding status, the applications waiting on the team, and the latest privileged actions."
      />

      {loading && !data ? (
        <LoadingRows rows={4} label="Loading the marketplace" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ status, label, icon: Icon }) => (
              <Link
                key={status}
                href={`/platform/shops?status=${status}`}
                className="rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <Card className="h-full transition-colors hover:bg-muted/40">
                  <CardContent className="flex flex-col gap-1">
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </span>
                    <span className="font-heading text-3xl font-semibold tabular-nums">
                      {counts.get(status) ?? 0}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {status === "live"
                        ? `in ${liveCities} ${liveCities === 1 ? "city" : "cities"}`
                        : status === "pending"
                          ? `${counts.get("approved") ?? 0} approved, not live yet`
                          : "View shops"}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>All statuses</CardTitle>
                <Link
                  href="/platform/shops"
                  className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
                >
                  All shops <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </CardHeader>
              <CardContent>
                <ul className="divide-y text-sm">
                  {SHOP_STATUSES.map((status) => (
                    <li key={status}>
                      <Link
                        href={`/platform/shops?status=${status}`}
                        className="flex items-center justify-between py-2 hover:text-primary"
                      >
                        <span>{STATUS_LABEL[status]}</span>
                        <span className="tabular-nums font-medium">{counts.get(status) ?? 0}</span>
                      </Link>
                    </li>
                  ))}
                  <li className="flex items-center justify-between py-2 font-semibold">
                    <span>Total</span>
                    <span className="tabular-nums">{shops.length}</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Needs the team</CardTitle>
              </CardHeader>
              <CardContent>
                {queue.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No applications waiting. Nice.
                  </p>
                ) : (
                  <ul className="divide-y text-sm">
                    {queue.map((shop) => (
                      <li key={shop.id}>
                        <Link
                          href={`/platform/shops/${shop.id}`}
                          className="flex items-center justify-between gap-3 py-2.5 hover:text-primary"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{shop.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {shop.reference} · {shop.district}
                            </span>
                          </span>
                          <StatusPill status={shop.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>Recent privileged actions</CardTitle>
              <Link
                href="/platform/audit"
                className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
              >
                Audit log <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent>
              <AuditTable events={events.slice(0, 8)} shopNames={shopNames} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
