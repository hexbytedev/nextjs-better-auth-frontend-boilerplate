"use client";

import { useState, useEffect, useCallback } from "react";
import { authClient } from "@/lib/auth-client";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AuthHead, AuthShell } from "@/components/auth/auth-shell";
import { OtpInput } from "@/components/auth/otp-input";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

const COOLDOWN_SECONDS = 60;

interface VerificationPendingProps {
  email: string;
  callbackURL?: string;
  /** Where to go once the code is confirmed. */
  next?: string;
  variant?: "card" | "inline";
  title?: string;
  description?: ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function VerificationPending({
  email,
  callbackURL,
  next,
  variant = "card",
  title = "Check your e-mail",
  description,
  backHref = "/sign-in",
  backLabel = "Back to sign in",
}: VerificationPendingProps) {
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = useCallback(async () => {
    setResending(true);

    // Servers with codes switched on send a new code, the others a new link.
    let { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });
    if (error?.status === 404) {
      ({ error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: callbackURL ?? `${window.location.origin}/sign-in`,
      }));
    }

    if (!error) {
      setResent(true);
      setCooldown(COOLDOWN_SECONDS);
    }
    setResending(false);
  }, [email, callbackURL]);

  // Auto-hide success message when cooldown finishes
  useEffect(() => {
    if (resent && cooldown === 0) {
      const timer = setTimeout(() => setResent(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [resent, cooldown]);

  const defaultDescription = (
    <>
      We sent an email to{" "}
      <strong className="break-words">{email}</strong>. Enter the
      6-digit code from it, or click the link if it has one.
    </>
  );

  const resendButton = (
    <Button variant="ghost" size="sm" onClick={handleResend} disabled={resending || cooldown > 0}>
      {resending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {resending ? "Sending…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
    </Button>
  );

  const resentNote = resent ? (
    <p className="rounded-lg bg-sage-pale px-3.5 py-3 text-sm text-sage-ink" role="status">
      New e-mail sent. Check your inbox.
    </p>
  ) : null;

  const resendRow = (
    <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
      <span>Didn&apos;t get it? Check spam, or</span>
      {resendButton}
    </div>
  );

  if (variant === "inline") {
    return (
      <div className="grid gap-4 rounded-2xl border bg-card p-4" role="status" aria-live="polite">
        <div className="grid gap-1 text-center">
          <p className="text-sm font-bold">E-mail not verified</p>
          <p className="text-sm text-muted-foreground">
            {description ?? "Check your inbox for the code or link we sent."}
          </p>
        </div>
        <CodeForm email={email} next={next} />
        {resentNote}
        {resendRow}
      </div>
    );
  }

  return (
    <AuthShell variant="verify" back={{ href: backHref, label: backLabel }}>
      <AuthHead title={title}>{description ?? defaultDescription}</AuthHead>
      {resentNote}
      <CodeForm email={email} next={next} />
      {resendRow}
    </AuthShell>
  );
}

/** Confirm the address with the emailed 6-digit code. */
function CodeForm({ email, next }: { email: string; next?: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: failed } = await authClient.emailOtp.verifyEmail({ email, otp: code });
    if (!failed) {
      // Signed in already? The proxy sends /sign-in on to /dashboard.
      window.location.assign(next ?? `/sign-in`);
      return;
    }
    setError(
      failed.status === 404
        ? "This server confirms by link: click the link in the email."
        : failed.status === 429
          ? "Too many attempts. Please try again later."
          : "That code is wrong or has expired."
    );
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="grid w-full gap-[18px]">
      <div className="grid gap-1.5">
        <Label htmlFor="verify-code">6-digit code</Label>
        <OtpInput id="verify-code" value={code} onChange={setCode} invalid={Boolean(error)} />
        {error ? (
          <p role="alert" className="text-[13px] font-semibold text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={busy || code.length < 6}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Verify e-mail
      </Button>
    </form>
  );
}
