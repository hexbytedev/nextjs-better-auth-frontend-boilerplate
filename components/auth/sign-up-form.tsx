"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { Loader2, CircleAlert } from "lucide-react";
import { VerificationPending } from "@/components/verification-pending";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AuthDivider, AuthHead, AuthShell, ShopApplyPrompt } from "@/components/auth/auth-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { safeCallback } from "@/lib/routes";
import { PasswordMeter, WEAK_PASSWORD, isStrongPassword } from "@/components/auth/password-meter";
import type { SignUpFormProps } from "./types";

const ERROR_MAP: Record<string, string> = {
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with this email already exists. Please sign in instead.",
  INVALID_EMAIL: "Please enter a valid email address.",
  INVALID_PASSWORD: "Please enter a valid password.",
  PASSWORD_TOO_SHORT: "Password must be at least 10 characters.",
  PASSWORD_TOO_LONG: "Password is too long. Please use 128 characters or fewer.",
  FAILED_TO_CREATE_USER: "Failed to create your account. Please try again.",
  FAILED_TO_CREATE_SESSION:
    "Account created but sign-in failed. Please try signing in.",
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

export function SignUpForm({ onSuccess, showCardWrapper = true, callbackURL = "/verify-email" }: SignUpFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signedUp, setSignedUp] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!isStrongPassword(password)) {
      setError(WEAK_PASSWORD);
      return;
    }
    setLoading(true);

    const { error: signUpError, data } = await authClient.signUp.email(
      { name: name.trim(), email, password, callbackURL: `${window.location.origin}${safeCallback(callbackURL)}` },
      {
        onError: (ctx) => {
          setError(getErrorMessage(ctx.error));
        },
      }
    );

    if (signUpError) {
      setError(getErrorMessage(signUpError));
      setLoading(false);
      return;
    }

    if (!data?.token) {
      setSignedUp(true);
    } else {
      if (onSuccess) {
        onSuccess();
      } else {
        const next = safeCallback(callbackURL);
        window.location.href = next === "/verify-email" ? "/dashboard" : next;
      }
    }
    setLoading(false);
  };

  if (signedUp) {
    const next = safeCallback(callbackURL);
    return <VerificationPending email={email} next={next === "/verify-email" ? undefined : next} />;
  }

  const form = (
    <form onSubmit={handleSubmit} className="grid gap-[18px]">
      {error ? (
        <Alert variant="destructive" aria-live="polite">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-1.5">
        <Label htmlFor="auth-sign-up-name">Full name</Label>
        <Input
          id="auth-sign-up-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="auth-sign-up-email">E-mail address</Label>
        <Input
          id="auth-sign-up-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          spellCheck={false}
          required
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="auth-sign-up-password">Password</Label>
        <PasswordInput
          id="auth-sign-up-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          aria-describedby="password-rules"
          required
        />
        <PasswordMeter password={password} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {loading ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );

  if (!showCardWrapper) {
    return form;
  }

  const from = safeCallback(callbackURL);
  const signInHref = from === "/verify-email" || from === "/dashboard" ? "/sign-in" : `/sign-in?callbackURL=${encodeURIComponent(from)}`;

  return (
    <AuthShell variant="signUp">
      <AuthHead title="Create your account">
        Already have one? <Link href={signInHref}>Sign in</Link>
      </AuthHead>
      {form}
      <AuthDivider />
      <ShopApplyPrompt href="/studio/apply" />
    </AuthShell>
  );
}
