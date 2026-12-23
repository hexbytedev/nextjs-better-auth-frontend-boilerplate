"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleAlert, Loader2, MailCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AuthHead, AuthShell } from "@/components/auth/auth-shell";
import { AuthStatus } from "@/components/auth/auth-status";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: failed } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (!failed) return setSent(true);
    setError(
      failed.status === 429
        ? "Too many requests. Check your inbox and spam folder, or try again in a little while."
        : "We couldn't send the e-mail. Your password hasn't changed. Please try again in a minute."
    );
  }

  // The same screen whether or not the account exists.
  if (sent) {
    return (
      <AuthStatus
        icon={MailCheck}
        title="Check your e-mail"
        text={
          <>
            If an account exists for <strong>{email}</strong>, a reset link is on its way. It can take a few minutes, so
            check your spam folder too. The link works for 1 hour.
          </>
        }
      >
        <Link href="/sign-in" className={buttonVariants()}>
          Back to sign in
        </Link>
        <Button variant="outline" onClick={() => setSent(false)}>
          Use another e-mail
        </Button>
      </AuthStatus>
    );
  }

  return (
    <AuthShell variant="forgot" back={{ href: "/sign-in", label: "Back to sign in" }}>
      <AuthHead title="Forgot your password?">
        Enter the e-mail address you signed up with and we&apos;ll send you a link to choose a new password.
      </AuthHead>
      <form onSubmit={submit} className="grid gap-[18px]">
        {error ? (
          <Alert variant="destructive" aria-live="polite">
            <CircleAlert />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-1.5">
          <Label htmlFor="forgot-email">E-mail address</Label>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            spellCheck={false}
            required
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {busy ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-bold text-foreground underline underline-offset-3">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
