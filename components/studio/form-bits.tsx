"use client";

import type { ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Maps an error from the backend to a sentence the owner can act on. */
export function studioErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    if (err.status === 0) return "Could not reach the server. Check your connection and try again.";
    if (err.status === 401) return "Your session has expired. Please sign in again.";
    if (err.status === 403) return "This is not your shop, so you can't change it.";
    if (err.status === 409) return err.message || "This conflicts with the shop's current state.";
    if (err.status === 400 && err.fields && Object.keys(err.fields).length) {
      return "Some fields need attention. Check the messages below.";
    }
    if (err.status === 413) return "That file is too large.";
    if (err.status === 415) return "That file type isn't supported. Use PDF, JPG or PNG.";
    // 503: something the backend depends on is down, and the message says so.
    if (err.status === 503) return err.message;
    if (err.status >= 500) return "The server had a problem. Please try again in a moment.";
    return err.message || fallback;
  }
  return fallback;
}

/** Per-field messages of a 400 response, if any. */
export function fieldErrorsOf(err: unknown): Record<string, string> {
  return err instanceof ApiError && err.fields ? err.fields : {};
}

export function ErrorNotice({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive",
        className
      )}
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" aria-live="polite" className="flex min-h-5 items-center gap-1.5 text-sm text-muted-foreground">
      {children ? (
        <>
          <CircleCheck className="size-4 text-primary" aria-hidden="true" />
          {children}
        </>
      ) : null}
    </p>
  );
}

/** Label + control + hint + error, wired with aria-describedby. */
export function Field({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="text-xs font-normal text-muted-foreground">optional</span> : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** aria props for a control inside <Field>. */
export function describedBy(id: string, error?: string, hint?: boolean) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  } as const;
}

export const nativeSelectClass =
  "h-12 w-full min-w-0 text-base aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 rounded-lg border border-input bg-card px-3.5 outline-none transition-[color,box-shadow] hover:border-[#c4cec5] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

export const textareaClass =
  "min-h-16 w-full rounded-2xl border border-transparent bg-input/50 px-2.5 py-2 text-base outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm";

/** A pressed/unpressed chip button for multi-select (categories, days). */
export function Chip({
  pressed,
  onClick,
  children,
  label,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "h-8 rounded-2xl border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "In review",
  action_needed: "Action needed",
  approved: "Approved",
  live: "Live",
  suspended: "Suspended",
  rejected: "Not approved",
};

export const LEGAL_FORMS: [string, string][] = [
  ["einzel", "Einzelunternehmen"],
  ["gbr", "GbR"],
  ["ug", "UG (haftungsbeschränkt)"],
  ["gmbh", "GmbH"],
];

export const DAY_LABELS: [string, string][] = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
  ["sat", "Sat"],
  ["sun", "Sun"],
];

/** Statuses in which the workspace (menu, settings, team) can be edited. */
export const WORKSPACE_OPEN = ["approved", "live", "suspended"];
