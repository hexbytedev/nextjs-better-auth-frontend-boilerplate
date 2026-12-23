"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import {
  Building2,
  CalendarClock,
  CalendarRange,
  CircleAlert,
  Clock3,
  Home,
  LayoutGrid,
  Lock,
  Settings,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { api, useApi, type ShopView, qk } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StudioShopProvider } from "@/components/studio/shop-context";
import { ErrorNotice, STATUS_LABEL, WORKSPACE_OPEN, studioErrorMessage } from "@/components/studio/form-bits";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
};

export const STUDIO_NAV: NavItem[] = [
  { href: "/studio", label: "Overview", icon: Home },
  { href: "/studio/calendar", label: "Calendar", icon: CalendarRange },
  { href: "/studio/services", label: "Services", icon: LayoutGrid },
  { href: "/studio/team", label: "Team", icon: UserCheck },
  { href: "/studio/clients", label: "Clients", icon: Users },
  { href: "/studio/availability", label: "Availability", icon: CalendarClock },
  { href: "/studio/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/studio") return pathname === "/studio";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/studio";

  // The application flow needs no shop.
  if (pathname === "/studio/apply" || pathname.startsWith("/studio/apply/")) {
    return <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</div>;
  }

  return <ShopGate pathname={pathname}>{children}</ShopGate>;
}

function ShopGate({ pathname, children }: { pathname: string; children: ReactNode }) {
  const { data: shop, error, isLoading, reload } = useApi(qk.myShop(), api.me.shop);

  if (isLoading && !shop && !error) return <ShellSkeleton />;

  if (!shop) {
    if (error?.status === 404) return <NoShop />;
    if (error?.status === 401) return <SignInPrompt />;
    return (
      <CenteredCard title="Your shop couldn't be loaded">
        <ErrorNotice>{studioErrorMessage(error)}</ErrorNotice>
        <Button type="button" onClick={reload} className="w-fit">
          Try again
        </Button>
      </CenteredCard>
    );
  }

  if (shop.status === "rejected") return <Rejected shop={shop} />;

  const open = WORKSPACE_OPEN.includes(shop.status);
  const locked = !open && pathname !== "/studio";

  return (
    <StudioShopProvider shop={shop} reload={reload}>
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 md:grid-cols-[220px_minmax(0,1fr)]">
        <Sidebar shop={shop} pathname={pathname} open={open} />
        <main id="studio-main" className="grid min-w-0 content-start gap-6">
          <StatusBanner shop={shop} pathname={pathname} />
          {locked ? <LockedNotice /> : children}
        </main>
      </div>
    </StudioShopProvider>
  );
}

function Sidebar({ shop, pathname, open }: { shop: ShopView; pathname: string; open: boolean }) {
  return (
    <aside aria-label="Workspace" className="grid content-start gap-4">
      <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
          <Building2 className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 text-sm">
          <span className="block truncate font-medium">{shop.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {[shop.district, STATUS_LABEL[shop.status] ?? shop.status].filter(Boolean).join(" · ")}
          </span>
        </span>
      </div>
      <nav aria-label="Workspace" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex gap-1 md:flex-col">
          {STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            const disabled = !open && item.href !== "/studio";
            const cls = cn(
              "flex min-h-12 items-center gap-3 rounded-lg border border-transparent px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
              active ? "border-line-soft bg-card font-[650] text-foreground shadow-raised [&>svg:first-child]:text-apricot-ink" : "font-medium text-ink-soft hover:bg-primary/5 hover:text-foreground",
              disabled && "opacity-60"
            );
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cls}>
                  <Icon className="size-5" aria-hidden="true" />
                  {item.label}
                  {disabled ? (
                    <Lock className="ml-auto size-3" aria-label="Opens after approval" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

function StatusBanner({ shop, pathname }: { shop: ShopView; pathname: string }) {
  const onOverview = pathname === "/studio";
  const content: Record<string, { icon: ReactNode; title: string; text: string; tone: "info" | "warn" }> = {
    pending: {
      icon: <Clock3 className="size-5" aria-hidden="true" />,
      title: "Your application is in review",
      text: "We check every shop by hand, usually within 1–2 working days. After a short verification call you can add services and take bookings.",
      tone: "info",
    },
    action_needed: {
      icon: <CircleAlert className="size-5" aria-hidden="true" />,
      title: "We need one more thing from you",
      text: "Your application is paused until you've sent the documents we asked for.",
      tone: "warn",
    },
    approved: {
      icon: <Sparkles className="size-5" aria-hidden="true" />,
      title: "You're approved. Let's go live.",
      text: "Add your services and set your team's hours. Your shop appears in search once we switch it live.",
      tone: "info",
    },
    suspended: {
      icon: <ShieldAlert className="size-5" aria-hidden="true" />,
      title: "Your shop is suspended",
      text: "New bookings are paused and your shop is hidden from search. Appointments already confirmed stay valid. Please honour them.",
      tone: "warn",
    },
  };
  const c = content[shop.status];
  if (!c) return null;
  return (
    <section
      aria-label="Shop status"
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-2xl border p-4 text-sm",
        c.tone === "warn" ? "border-destructive/30 bg-destructive/5" : "border-border bg-muted/40"
      )}
    >
      <span className={c.tone === "warn" ? "text-destructive" : "text-foreground"}>{c.icon}</span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <strong className="font-medium">{c.title}</strong>
        <p className="text-muted-foreground">
          {c.text} Reference <code className="font-mono text-foreground">{shop.reference}</code>.
        </p>
      </div>
      {!onOverview && shop.status !== "suspended" ? (
        <Link href="/studio" className={buttonVariants({ variant: "outline", size: "sm" })}>
          {shop.status === "action_needed" ? "Update documents" : "View status"}
        </Link>
      ) : null}
    </section>
  );
}

function LockedNotice() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="size-5" aria-hidden="true" />
          Opens once your shop is approved
        </CardTitle>
        <CardDescription>
          Services, team, availability and settings open after we&apos;ve checked your documents and called you once.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/studio" className={buttonVariants()}>
          Back to overview
        </Link>
      </CardContent>
    </Card>
  );
}

function CenteredCard({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-lg flex-1 px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
        {children ? <CardContent className="grid gap-4">{children}</CardContent> : null}
      </Card>
    </div>
  );
}

function NoShop() {
  return (
    <CenteredCard
      title="List your salon on Morrow"
      description="Fill your chairs with people who already want to book. 15% only on bookings that come through Morrow, paid every Tuesday. Verified in 1–2 working days."
    >
      <Link href="/studio/apply" className={cn(buttonVariants({ size: "lg" }), "w-fit")}>
        Apply as a shop
      </Link>
    </CenteredCard>
  );
}

function SignInPrompt() {
  return (
    <CenteredCard title="Sign in to open your shop workspace">
      <Link href="/sign-in?callbackURL=%2Fstudio" className={cn(buttonVariants(), "w-fit")}>
        Sign in
      </Link>
    </CenteredCard>
  );
}

function Rejected({ shop }: { shop: ShopView }) {
  return (
    <CenteredCard
      title="Your application wasn't approved"
      description={
        <>
          Reference <code className="font-mono">{shop.reference}</code> · {shop.name}
        </>
      }
    >
      {shop.rejectionReason ? (
        <p className="rounded-2xl bg-muted p-3 text-sm">{shop.rejectionReason}</p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Your documents are deleted 30 days after the decision. If something has changed, you can apply again.
      </p>
      <Link href="/studio/apply" className={cn(buttonVariants(), "w-fit")}>
        Apply again
      </Link>
    </CenteredCard>
  );
}

function ShellSkeleton() {
  return (
    <div
      className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 md:grid-cols-[220px_minmax(0,1fr)]"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading your shop…</span>
      <div className="hidden gap-2 md:grid md:content-start">
        <div className="h-16 animate-pulse rounded-2xl bg-muted" />
        {STUDIO_NAV.map((n) => (
          <div key={n.href} className="h-9 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="grid content-start gap-4">
        <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted/70" />
      </div>
    </div>
  );
}
