"use client";

import Link from "next/link";
import { AlertCircle, ShieldAlert } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shop statuses in onboarding order, with the labels the team sees. */
export const SHOP_STATUSES = [
  "pending",
  "action_needed",
  "approved",
  "live",
  "suspended",
  "rejected",
] as const;

export type ShopStatus = (typeof SHOP_STATUSES)[number];

export const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for approval",
  action_needed: "Documents requested",
  approved: "Approved",
  live: "Live",
  suspended: "Suspended",
  rejected: "Rejected",
};

export const STATUS_SHORT: Record<string, string> = {
  pending: "Pending",
  action_needed: "Action needed",
  approved: "Approved",
  live: "Live",
  suspended: "Suspended",
  rejected: "Rejected",
};

const STATUS_CLASS: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  action_needed: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  approved: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  live: "bg-primary/10 text-primary",
  suspended: "bg-destructive/10 text-destructive",
  rejected: "bg-muted text-muted-foreground",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        STATUS_CLASS[status] ?? "bg-muted text-muted-foreground"
      )}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export const DOCUMENT_LABEL: Record<string, string> = {
  registration: "Business registration (Gewerbeanmeldung)",
  id: "Owner's ID document",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  download_document: "Downloaded a document",
  view_iban: "Viewed the full IBAN",
};

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/** The server's message for 4xx answers (409 says why); a generic line otherwise. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status >= 500) return "Something went wrong on our side. Please try again.";
    return error.message || "The request was refused.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "Could not reach the server. Check your connection and try again.";
}

export function ErrorAlert({ error, title }: { error: unknown; title?: string }) {
  if (!error) return null;
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle aria-hidden="true" />
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      <AlertDescription>{errorMessage(error)}</AlertDescription>
    </Alert>
  );
}

export function PlatformOnly() {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl border bg-card px-6 py-12 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <ShieldAlert className="size-6 text-muted-foreground" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-xl font-semibold">Platform team only</h1>
      <p className="text-sm text-muted-foreground">
        This back office is for the Morrow platform team. Your account doesn&apos;t
        have platform access. If you think it should, ask a platform admin.
      </p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Back to the home page
      </Link>
    </div>
  );
}

/** Wraps a page's error: the 403 state, or an alert. */
export function PageError({ error }: { error: unknown }) {
  if (isForbidden(error)) return <PlatformOnly />;
  if (error instanceof ApiError && error.status === 401) {
    return (
      <Alert role="alert">
        <ShieldAlert aria-hidden="true" />
        <AlertTitle>Sign in to continue</AlertTitle>
        <AlertDescription>
          <span>The platform back office needs a signed-in platform account. </span>
          <Link href="/sign-in" className="font-medium underline underline-offset-4">
            Sign in
          </Link>
        </AlertDescription>
      </Alert>
    );
  }
  return <ErrorAlert error={error} title="Could not load this page" />;
}

export function PageHead({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-xs font-medium text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
        {sub ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function LoadingRows({ rows = 4, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

export const selectClass =
  "h-10 text-sm rounded-lg border border-input bg-card px-3.5 outline-none transition-[color,box-shadow] hover:border-[#c4cec5] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

export const textareaClass =
  "flex min-h-20 w-full rounded-2xl border border-transparent bg-input/50 px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive";
