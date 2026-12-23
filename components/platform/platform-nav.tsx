"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/platform", label: "Overview" },
  { href: "/platform/shops", label: "Shops" },
  { href: "/platform/audit", label: "Audit log" },
];

export function PlatformNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Platform" className="flex gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const active =
          link.href === "/platform" ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-2xl px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
