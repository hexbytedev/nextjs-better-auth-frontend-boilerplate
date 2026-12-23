"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError, formatDate, qk, useApi, type Invite } from "@/lib/api";
import { useAuth } from "@/components/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/discovery/states";

const CLOSED: Record<Exclude<Invite["status"], "open">, [string, string]> = {
  expired: ["This invitation has expired", "Ask the shop to send a new one."],
  revoked: ["This invitation was cancelled", "Ask the shop if that was a mistake."],
  accepted: ["This invitation was already accepted", "Sign in with that account to see your visits."],
  on_hold: ["This invitation is on hold", "The link works again once the shop lifts the hold."],
};

/** The page behind the link in the invitation e-mail. */
export function InviteView() {
  const token = useSearchParams().get("token") ?? "";
  const { data: invite, error, reload } = useApi(qk.invite(token), () => api.invites.lookup(token), {
    enabled: Boolean(token),
  });

  if (!token || error?.status === 404 || error?.status === 400) {
    return <Frame title="This link doesn't work" text="Open the link in your invitation e-mail again, or ask the shop for a new one." />;
  }
  if (error) {
    return (
      <Frame title="We couldn't open the invitation">
        <ErrorState error={error} onRetry={reload} />
      </Frame>
    );
  }
  if (!invite) return <Frame title="Opening your invitation…" />;
  if (invite.status !== "open") {
    const [title, text] = CLOSED[invite.status];
    return (
      <Frame title={title} text={text}>
        <Link href="/sign-in?callbackURL=%2Fstaff" className={buttonVariants({ variant: "outline" })}>Sign in</Link>
      </Frame>
    );
  }
  return <Accept invite={invite} token={token} />;
}

function Accept({ invite, token }: { invite: Invite; token: string }) {
  const router = useRouter();
  const { user, isSignedIn, isLoaded, signOut } = useAuth();
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const email = typeof user?.email === "string" ? user.email : "";
  const callbackURL = encodeURIComponent(`/invite?token=${encodeURIComponent(token)}`);
  const otherAddress = isSignedIn && email.toLowerCase() !== invite.email.toLowerCase();

  async function accept() {
    setBusy(true);
    setError(null);
    try {
      await api.invites.accept(token);
      router.push("/staff");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Frame
      title={`Join ${invite.shopName}`}
      text={`${invite.staffName} · ${invite.jobTitle}. Invited as ${invite.email}; the link works until ${formatDate(invite.expiresAt)}.`}
    >
      {!isLoaded ? null : !isSignedIn ? (
        <>
          <p className="text-sm">Sign in or create an account with <strong>{invite.email}</strong>, then confirm it.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/sign-up?callbackURL=${callbackURL}`} className={buttonVariants()}>Create account</Link>
            <Link href={`/sign-in?callbackURL=${callbackURL}`} className={buttonVariants({ variant: "outline" })}>Sign in</Link>
          </div>
        </>
      ) : otherAddress ? (
        <>
          <p role="alert" className="text-sm">
            You&apos;re signed in as {email}. This invitation is for {invite.email}.
          </p>
          <Button variant="outline" onClick={signOut} className="w-fit">Sign out</Button>
        </>
      ) : (
        <>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            <span>I accept the terms for staff accounts.</span>
          </label>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <Button onClick={accept} disabled={!terms || busy} className="w-fit">
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Accept invitation
          </Button>
        </>
      )}
    </Frame>
  );
}

function Frame({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-lg flex-1 px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          {text ? <CardDescription>{text}</CardDescription> : null}
        </CardHeader>
        {children ? <CardContent className="grid gap-4">{children}</CardContent> : null}
      </Card>
    </div>
  );
}
