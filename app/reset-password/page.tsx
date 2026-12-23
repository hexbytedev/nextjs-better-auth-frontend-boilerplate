"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, Loader2, TriangleAlert } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AuthHead, AuthShell } from "@/components/auth/auth-shell";
import { AuthStatus } from "@/components/auth/auth-status";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordMeter, WEAK_PASSWORD, isStrongPassword } from "@/components/auth/password-meter";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

/** The e-mailed link lands here with `?token=`, or with `?error=` if it no longer works. */
function ResetPassword() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deadLink, setDeadLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!isStrongPassword(password)) return setError(WEAK_PASSWORD);
    if (password !== confirm) return setError("The two passwords don't match. Type the same new password in both fields.");
    setBusy(true);
    setError("");
    const { error: failed } = await authClient.resetPassword({ newPassword: password, token });
    if (!failed) {
      // A leftover session cookie would send /sign-in straight on to the dashboard.
      await authClient.signOut();
      router.replace("/sign-in?changed=1");
      return;
    }
    setBusy(false);
    if (failed.code === "INVALID_TOKEN") return setDeadLink(true);
    setError(failed.status === 429 ? "Too many attempts. Please try again later." : (failed.message ?? "Something went wrong. Please try again."));
  }

  if (!token || deadLink || params.has("error")) {
    return (
      <AuthStatus
        icon={TriangleAlert}
        tone="warn"
        title="This reset link isn't valid"
        text="Reset links work once, for 1 hour. Request a new one and use the link from the newest e-mail."
      >
        <Link href="/forgot-password" className={buttonVariants()}>
          Request a new link
        </Link>
        <Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>
          Back to sign in
        </Link>
      </AuthStatus>
    );
  }

  return (
    <AuthShell variant="reset" back={{ href: "/sign-in", label: "Back to sign in" }}>
      <AuthHead title="Set a new password">Choose something you don&apos;t use anywhere else.</AuthHead>
      <form onSubmit={submit} className="grid gap-[18px]">
        {error ? (
          <Alert variant="destructive" aria-live="polite">
            <CircleAlert />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-1.5">
          <Label htmlFor="reset-password">New password</Label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            aria-describedby="password-rules"
            required
          />
          <PasswordMeter password={password} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="reset-confirm">Repeat new password</Label>
          <PasswordInput
            id="reset-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {busy ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}
