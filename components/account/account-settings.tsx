"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, KeyRound } from "lucide-react";
import { api, useApi, type User, qk } from "@/lib/api";
import { useAuth } from "@/components/auth/auth-provider";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiErrorState } from "@/components/bookings/api-error-state";
import { NotificationsForm } from "./notifications-form";
import { ProfileForm } from "./profile-form";

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** The signed-in customer's profile and notification settings. */
export function AccountSettings() {
  const { user: authUser } = useAuth();
  const email = (authUser as { email?: string | null } | null)?.email ?? null;
  const authName = (authUser as { name?: string | null } | null)?.name ?? "";

  const me = useApi(qk.me(), api.me.get);
  const cities = useApi(qk.cities(), api.catalog.cities);
  // Saved changes replace the loaded user without refetching.
  const [saved, setSaved] = useState<User | null>(null);
  const user = saved ?? me.data;

  const displayName = user?.name || authName || "Your account";

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-base font-semibold text-primary-foreground"
        >
          {initials(displayName)}
        </span>
        <div className="min-w-0">
          <h1 className="editorial text-4xl sm:text-5xl">Account</h1>
          <p className="truncate text-sm text-muted-foreground">
            {displayName}
            {email ? ` · ${email}` : ""}
          </p>
        </div>
      </header>

      {me.error && !user ? (
        <ApiErrorState
          error={me.error}
          callbackURL="/account"
          onRetry={me.reload}
          title="We couldn't load your account"
        />
      ) : !user ? (
        <div aria-busy="true" aria-live="polite" className="space-y-4">
          <span className="sr-only">Loading your account…</span>
          <Skeleton className="h-96 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          <ProfileForm
            key={`profile-${user.id}`}
            user={user}
            email={email}
            cities={cities.data}
            citiesError={!!cities.error}
            onSaved={setSaved}
          />
          <NotificationsForm key={`notifications-${user.id}`} user={user} onSaved={setSaved} />
        </>
      )}

      <Card size="sm">
        <CardContent className="divide-y p-0">
          <LinkRow
            href="/bookings"
            icon={<CalendarDays className="size-4" aria-hidden="true" />}
            title="My appointments"
            description="Upcoming and past visits at every shop."
          />
          <LinkRow
            href="/settings"
            icon={<KeyRound className="size-4" aria-hidden="true" />}
            title="Security"
            description="Password, two-factor authentication and passkeys."
          />
        </CardContent>
      </Card>
    </div>
  );
}

function LinkRow({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 px-(--card-spacing) py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <ChevronRight
        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
