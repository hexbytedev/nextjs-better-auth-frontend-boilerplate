"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { SignInButton } from "@/components/auth/sign-in-button";
import { SignUpButton } from "@/components/auth/sign-up-button";
import { Show } from "@/components/auth/show";

// The account deletion link redirects here with this flag once the account is gone.
function AccountDeletedNotice() {
  if (!useSearchParams().has("account-deleted")) return null;
  return (
    <p className="text-sm text-sage-ink" role="status">
      Your account and its data have been deleted.
    </p>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <BrandMark className="size-16" />
        </div>
        <h1 className="editorial text-6xl sm:text-7xl">Morrow</h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          Pick a city and a treatment, compare independent shops, and book a free
          time. Prices include VAT; you pay at the shop.
        </p>
        <Link href="/explore" className={buttonVariants({ size: "lg" })}>
          Find a shop
        </Link>

        <Suspense fallback={null}>
          <AccountDeletedNotice />
        </Suspense>

        <Show when="signed-out">
          <div className="flex gap-4 justify-center">
            <SignInButton />
            <SignUpButton />
          </div>
        </Show>

        <Show when="signed-in">
          <Link href="/dashboard" className="block text-sm underline underline-offset-4">
            Go to my home
          </Link>
        </Show>
      </div>
    </div>
  );
}
