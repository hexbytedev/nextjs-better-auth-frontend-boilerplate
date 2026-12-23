"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Brush,
  Flower2,
  Hand,
  type LucideIcon,
  Scissors,
  Sparkles,
  Eye,
} from "lucide-react";
import { ApiError } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Hair: Scissors,
  Nails: Brush,
  Skin: Flower2,
  Massage: Hand,
  Brows: Eye,
};

export function CategoryIcon({ category, className }: { category?: string; className?: string }) {
  const Icon = (category && CATEGORY_ICONS[category]) || Sparkles;
  return <Icon className={cn("size-4", className)} aria-hidden="true" />;
}

export function CategoryLabel({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      <CategoryIcon category={category} className="size-3" />
      {category}
    </span>
  );
}

/** The current path with its query, for sign-in callbacks. */
export function useCurrentPath(): string {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return search ? `${pathname}?${search}` : pathname;
}

export function signInHref(callbackURL: string): string {
  return `/sign-in?callbackURL=${encodeURIComponent(callbackURL)}`;
}

/** A failed request: maps ApiError statuses to something a customer can act on. */
export function ErrorState({
  error,
  onRetry,
  notFound,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  /** Shown instead of the server message on 404. */
  notFound?: { title: string; description: string; action?: ReactNode };
  className?: string;
}) {
  const status = error instanceof ApiError ? error.status : -1;

  if (status === 404 && notFound) {
    return (
      <EmptyState
        className={className}
        title={notFound.title}
        description={notFound.description}
        action={notFound.action}
      />
    );
  }

  let title = "Something went wrong";
  let description = error instanceof Error ? error.message : "Please try again in a moment.";
  if (status === 0) {
    title = "You seem to be offline";
    description = "We couldn't reach Morrow. Check your connection and try again.";
  } else if (status === 429) {
    title = "Too many requests";
    description = "Please wait a few seconds, then try again.";
  } else if (status >= 500) {
    description = "Morrow had a problem loading this. Please try again in a moment.";
  }

  return (
    <Alert variant="destructive" className={className}>
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{description}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center",
        className
      )}
    >
      {icon ? (
        <span className="mb-1 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </span>
      ) : null}
      <p className="font-heading text-lg font-medium">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function SignInPrompt({ callbackURL, message }: { callbackURL: string; message?: string }) {
  return (
    <Alert>
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Sign in to book</AlertTitle>
      <AlertDescription>
        <p>{message ?? "Your booking is saved on this page. Sign in or create an account to confirm it."}</p>
        <Link href={signInHref(callbackURL)} className="mt-2 inline-block font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </AlertDescription>
    </Alert>
  );
}
