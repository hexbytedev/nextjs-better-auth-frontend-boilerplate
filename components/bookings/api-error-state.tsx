"use client";

import Link from "next/link";
import { CircleAlert, LogIn, RotateCcw } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";

/** True when the API says the session is missing or expired. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** A page-level error: a sign-in prompt for 401, otherwise a retryable alert. */
export function ApiErrorState({
  error,
  callbackURL,
  onRetry,
  title = "Something went wrong",
  notFoundMessage,
}: {
  error: unknown;
  callbackURL: string;
  onRetry?: () => void;
  title?: string;
  notFoundMessage?: string;
}) {
  if (isUnauthorized(error)) {
    return <SignInPrompt callbackURL={callbackURL} />;
  }

  const notFound = error instanceof ApiError && error.status === 404;
  const message =
    notFound && notFoundMessage
      ? notFoundMessage
      : error instanceof ApiError && error.status === 0
        ? "We couldn't reach Morrow. Check your connection and try again."
        : error instanceof ApiError && error.status === 403
          ? "This account can't open this page. If you think that's wrong, contact Morrow support."
          : "We couldn't load this right now. Please try again in a moment.";

  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>{notFound && notFoundMessage ? "Not found" : title}</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        {onRetry && !notFound ? (
          <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            Try again
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

/** Shown when the session has expired: sign in again and come back here. */
export function SignInPrompt({ callbackURL }: { callbackURL: string }) {
  return (
    <Alert>
      <LogIn aria-hidden="true" />
      <AlertTitle>Please sign in again</AlertTitle>
      <AlertDescription>
        <p>Your session has ended. Sign in to see your visits and account.</p>
        <Link
          href={`/sign-in?callbackURL=${encodeURIComponent(callbackURL)}`}
          className={buttonVariants({ size: "sm", className: "mt-3 no-underline!" })}
        >
          Sign in
        </Link>
      </AlertDescription>
    </Alert>
  );
}
