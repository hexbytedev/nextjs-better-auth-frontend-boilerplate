"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SignUpForm } from "@/components/auth/sign-up-form";

function SignUpFormWithCallback() {
  const callbackURL = useSearchParams().get("callbackURL") || "/verify-email";
  return <SignUpForm showCardWrapper callbackURL={callbackURL} />;
}

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUpFormWithCallback />
    </Suspense>
  );
}
