"use client";

import { useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, CircleAlert, Fingerprint, Mail } from "lucide-react";
import Link from "next/link";
import { VerificationPending } from "@/components/verification-pending";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AuthDivider, AuthHead, AuthShell, ShopApplyPrompt } from "@/components/auth/auth-shell";
import { EmailCodeSignIn } from "@/components/auth/email-code-sign-in";
import { PasswordInput } from "@/components/auth/password-input";
import { OtpInput } from "@/components/auth/otp-input";
import { safeCallback } from "@/lib/routes";
import type { SignInFormProps } from "./types";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

const ERROR_MAP: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Invalid email or password. Please try again.",
  EMAIL_NOT_VERIFIED: "Please verify your email before signing in.",
  INVALID_EMAIL: "Please enter a valid email address.",
  FAILED_TO_CREATE_SESSION: "Something went wrong. Please try again.",
};

function getErrorMessage(error: unknown): string {
  const code = (error as unknown as { code?: string })?.code;
  const status = (error as unknown as { status?: number })?.status;

  if (status === 429) return "Too many attempts. Please try again later.";
  if (code && ERROR_MAP[code]) return ERROR_MAP[code];
  return (
    (error as unknown as { message?: string })?.message ??
    "Something went wrong. Please try again."
  );
}

function isEmailNotVerified(error: unknown): boolean {
  return (error as unknown as { code?: string })?.code === "EMAIL_NOT_VERIFIED";
}

/** Back to where the visitor came from, else the role's home (/dashboard). */
function destination(): string {
  return safeCallback(new URLSearchParams(window.location.search).get("callbackURL"));
}

export function SignInForm({ onSuccess, showCardWrapper = true }: SignInFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [signUpHref, setSignUpHref] = useState("/sign-up");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [backupCode, setBackupCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [emailCode, setEmailCode] = useState(false);

  // Carry "where you came from" over to sign-up.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const from = params.get("callbackURL");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable after mount
    setPasswordChanged(params.has("changed"));
    if (from) setSignUpHref(`/sign-up?callbackURL=${encodeURIComponent(from)}`);
  }, []);

  // Preload passkeys for conditional UI (browser autofill)
  useEffect(() => {
    if (
      !PublicKeyCredential?.isConditionalMediationAvailable ||
      !PublicKeyCredential.isConditionalMediationAvailable()
    ) {
      return;
    }
    void authClient.signIn.passkey({ autoFill: true });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setShowResend(false);

    await authClient.signIn.email(
      { email, password, rememberMe: remember },
      {
        onSuccess: (ctx) => {
          if (ctx.data.twoFactorRedirect) {
            setTwoFactorRequired(true);
            setLoading(false);
            return;
          }
          if (onSuccess) {
            onSuccess();
          } else {
            window.location.href = destination();
          }
        },
        onError: (ctx) => {
          setError(getErrorMessage(ctx.error));
          setShowResend(isEmailNotVerified(ctx.error));
          setLoading(false);
        },
      }
    );
  };

  const handleTwoFactorVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setTwoFactorLoading(true);

    const { error: failed } = useBackupCode
      ? await authClient.twoFactor.verifyBackupCode({ code: backupCode.trim(), trustDevice })
      : await authClient.twoFactor.verifyTotp({ code: twoFactorCode, trustDevice });

    if (failed) {
      setError(
        failed.code === "INVALID_TWO_FACTOR_COOKIE"
          ? "This sign-in has timed out. Go back and enter your password again."
          : failed.status === 429
            ? "Too many attempts. Please try again later."
            : (failed.message ?? "Invalid code. Please try again.")
      );
      setTwoFactorLoading(false);
      return;
    }

    if (onSuccess) {
      onSuccess();
    } else {
      window.location.href = destination();
    }
  };

  const handlePasskeySignIn = async () => {
    setPasskeyLoading(true);
    setError("");

    const { error: passkeyError } = await authClient.signIn.passkey({
      fetchOptions: {
        onSuccess: () => {
          if (onSuccess) {
            onSuccess();
          } else {
            window.location.href = destination();
          }
        },
        onError: (ctx) => {
          setError(ctx.error.message ?? "Passkey sign-in failed. Please try again.");
        },
      },
    });

    if (passkeyError) {
      setError(passkeyError.message ?? "Passkey sign-in failed. Please try again.");
    }
    setPasskeyLoading(false);
  };

  const handleSocialSignIn = async (provider: "github" | "google") => {
    setSocialLoading(provider);
    setError("");

    const { error: socialError } = await authClient.signIn.social({
      provider,
      callbackURL: `${window.location.origin}${destination()}`,
    });

    if (socialError) {
      setError(socialError.message ?? `Failed to sign in with ${provider}.`);
      setSocialLoading(null);
    }
  };

  const busy = loading || passkeyLoading || socialLoading !== null;

  const form = (
    <form onSubmit={twoFactorRequired ? handleTwoFactorVerify : handleSubmit} className="grid gap-[18px]">
      {error ? (
        <Alert variant="destructive" aria-live="polite">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {twoFactorRequired ? (
        <>
          {useBackupCode ? (
            <div className="grid gap-1.5">
              <Label htmlFor="auth-backup-code">Backup code</Label>
              <Input
                id="auth-backup-code"
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value)}
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="auth-backup-hint"
                required
              />
              <p id="auth-backup-hint" className="text-xs text-muted-foreground">
                Type it exactly as you saved it, including capitals and the dash. Each code works once.
              </p>
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="auth-2fa-code">Verification code</Label>
              <OtpInput id="auth-2fa-code" value={twoFactorCode} onChange={setTwoFactorCode} />
            </div>
          )}
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink-soft">
            <Checkbox checked={trustDevice} onCheckedChange={setTrustDevice} />
            Trust this device for 30 days. Only on your own computer.
          </label>
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={twoFactorLoading || (useBackupCode ? !backupCode.trim() : twoFactorCode.length < 6)}
          >
            {twoFactorLoading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {twoFactorLoading ? "Checking…" : useBackupCode ? "Verify backup code" : "Verify and continue"}
          </Button>
          <div className="grid justify-items-center">
            <Button type="button" variant="link" onClick={() => { setUseBackupCode((v) => !v); setError(""); }}>
              {useBackupCode ? "Back to the 6-digit code" : "Use a backup code"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => { setTwoFactorRequired(false); setUseBackupCode(false); setTwoFactorCode(""); setBackupCode(""); setError(""); }}
            >
              Back to sign in
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor="auth-sign-in-email">E-mail address</Label>
            <Input
              id="auth-sign-in-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email webauthn"
              spellCheck={false}
              required
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="auth-sign-in-password">Password</Label>
            <PasswordInput
              id="auth-sign-in-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-6 cursor-pointer items-center gap-3 text-sm text-ink-soft">
              <Checkbox checked={remember} onCheckedChange={setRemember} />
              Keep me signed in
            </label>
            <Link href="/forgot-password" className="text-sm font-[650] underline underline-offset-3">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {loading ? "Signing in…" : "Sign in"}
          </Button>

          <AuthDivider />

          <div className="grid gap-2.5">
            <Button type="button" variant="outline" className="w-full" onClick={() => { setError(""); setEmailCode(true); }} disabled={busy}>
              <Mail aria-hidden="true" />
              Sign in with an emailed code
            </Button>
            <div className="grid grid-cols-2 gap-2.5">
              <Button type="button" variant="outline" onClick={() => handleSocialSignIn("github")} disabled={busy}>
                {socialLoading === "github" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <GitHubIcon />}
                GitHub
              </Button>
              <Button type="button" variant="outline" onClick={() => handleSocialSignIn("google")} disabled={busy}>
                {socialLoading === "google" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <GoogleIcon />}
                Google
              </Button>
            </div>
            <Button type="button" variant="outline" className="w-full" onClick={handlePasskeySignIn} disabled={busy}>
              {passkeyLoading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Fingerprint aria-hidden="true" />}
              Sign in with passkey
            </Button>
          </div>
        </>
      )}
    </form>
  );

  const body = (
    <>
      {emailCode ? (
        <EmailCodeSignIn
          email={email}
          onEmailChange={setEmail}
          onSignedIn={() => (onSuccess ? onSuccess() : window.location.assign(destination()))}
          onBack={() => setEmailCode(false)}
        />
      ) : (
        form
      )}
      {showResend ? <VerificationPending variant="inline" email={email} /> : null}
    </>
  );

  if (!showCardWrapper) return body;

  return (
    <AuthShell variant={twoFactorRequired ? "twoFactor" : "signIn"}>
      {twoFactorRequired ? (
        <AuthHead title={useBackupCode ? "Use a backup code" : "Enter your code"}>
          {useBackupCode
            ? "Enter one of the backup codes you saved when you turned on two-step verification."
            : "Enter the 6-digit code from your authenticator app."}
        </AuthHead>
      ) : (
        <AuthHead title="Sign in">
          New to Morrow? <Link href={signUpHref}>Create an account</Link>
        </AuthHead>
      )}
      {passwordChanged && !twoFactorRequired ? (
        <p className="rounded-lg bg-sage-pale px-3.5 py-3 text-sm text-sage-ink" role="status">
          <strong>Password updated.</strong> Sign in with your new password.
        </p>
      ) : null}
      <div className="grid gap-[18px]">{body}</div>
      {twoFactorRequired || emailCode ? null : <ShopApplyPrompt href="/sign-up?callbackURL=%2Fstudio%2Fapply" />}
    </AuthShell>
  );
}
