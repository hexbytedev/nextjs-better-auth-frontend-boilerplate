"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { Show } from "@/components/auth/show";
import { UserButton } from "@/components/auth/user-button";
import { SignInButton } from "@/components/auth/sign-in-button";
import { SignUpButton } from "@/components/auth/sign-up-button";
import { api, qk, useApi } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Sign-in screens bring their own layout. */
const BARE_ROUTES = ["/sign-in", "/sign-up", "/verify-email", "/forgot-password", "/reset-password"];

const PUBLIC_LINKS = [{ href: "/explore", label: "Explore" }];

/** The role comes from the backend (GET /me); nobody picks one. */
const ROLE_LINKS: Record<string, { href: string; label: string }[]> = {
  customer: [
    { href: "/bookings", label: "My bookings" },
    { href: "/account", label: "Account" },
    { href: "/studio", label: "For shops" },
  ],
  shop_owner: [
    { href: "/bookings", label: "My bookings" },
    { href: "/account", label: "Account" },
    { href: "/studio", label: "Studio" },
  ],
  staff: [
    { href: "/staff", label: "My visits" },
    { href: "/bookings", label: "My bookings" },
    { href: "/account", label: "Account" },
  ],
  platform: [
    { href: "/platform", label: "Platform" },
    { href: "/account", label: "Account" },
  ],
};

function RoleLinks() {
  const { data } = useApi(qk.me(), api.me.get);
  return (ROLE_LINKS[data?.role ?? ""] ?? []).map((link) => <NavLink key={link.href} {...link} />);
}

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 items-center rounded-md px-3.5 text-sm whitespace-nowrap transition-colors hover:bg-primary/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none",
        isActive
          ? "font-[650] text-foreground after:absolute after:inset-x-3.5 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-apricot"
          : "font-medium text-ink-soft"
      )}
    >
      {label}
    </Link>
  );
}

export function Navbar() {
  if (BARE_ROUTES.includes(usePathname())) return null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-18">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[21px] font-bold tracking-[-0.045em]">
          <BrandMark />
          <span className="hidden sm:inline">Morrow</span><span className="sr-only sm:hidden">Morrow</span>
        </Link>

        <nav aria-label="Main" className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {PUBLIC_LINKS.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}
          <Show when="signed-in">
            <RoleLinks />
          </Show>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <Show when="signed-out">
            <SignInButton />
            <SignUpButton />
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </div>
      </div>
    </header>
  );
}
