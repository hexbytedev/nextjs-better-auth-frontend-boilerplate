"use client";

import { useState } from "react";
import { CircleAlert, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { OtpInput } from "@/components/auth/otp-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function message(failed: { status: number; code?: string }): string {
  if (failed.status === 404) return "Sign-in by code is switched off. Use your password instead.";
  if (failed.status === 429) return "Too many attempts. Please try again later.";
  if (failed.code === "OTP_EXPIRED") return "This code has expired. Send a new one.";
  if (failed.code === "TOO_MANY_ATTEMPTS") return "Too many wrong tries. Send a new code.";
  if (failed.code === "INVALID_OTP") return "That code isn't right.";
  return "Something went wrong. Please try again.";
}

/** Passwordless sign-in: an e-mail address, then the 6-digit code sent to it. */
export function EmailCodeSignIn({
  email,
  onEmailChange,
  onSignedIn,
  onBack,
}: {
  email: string;
  onEmailChange: (email: string) => void;
  onSignedIn: () => void;
  onBack: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    setBusy(true);
    setError("");
    const { error: failed } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    setBusy(false);
    if (failed) return setError(message(failed));
    setCode("");
    setSent(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sent) return send();
    setBusy(true);
    setError("");
    const { error: failed } = await authClient.signIn.emailOtp({ email, otp: code });
    if (!failed) return onSignedIn();
    setError(message(failed));
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-[18px]">
      {error ? (
        <Alert variant="destructive" aria-live="polite">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {sent ? (
        <div className="grid gap-2">
          <p className="text-sm text-muted-foreground" role="status">
            We sent a code to <strong className="font-[650] break-words text-foreground">{email}</strong>.
          </p>
          <Label htmlFor="sign-in-code">6-digit code</Label>
          <OtpInput id="sign-in-code" value={code} onChange={setCode} />
        </div>
      ) : (
        <div className="grid gap-1.5">
          <Label htmlFor="sign-in-code-email">E-mail address</Label>
          <Input
            id="sign-in-code-email"
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            autoComplete="email"
            spellCheck={false}
            required
          />
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={busy || (sent && code.length < 6)}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {sent ? "Sign in" : "Email me a code"}
      </Button>
      <div className="grid justify-items-center">
        {sent ? (
          <Button type="button" variant="link" onClick={send} disabled={busy}>
            Send a new code
          </Button>
        ) : null}
        <Button type="button" variant="ghost" onClick={onBack}>
          Sign in with password
        </Button>
      </div>
    </form>
  );
}
