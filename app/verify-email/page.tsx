"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { AuthStatus } from "@/components/auth/auth-status";
import { CircleAlert, MailCheck } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_TOKEN: "This verification link is invalid. Please request a new one.",
  TOKEN_EXPIRED:
    "This verification link has expired. Please request a new one.",
  USER_NOT_FOUND:
    "Account not found. The account may have been deleted.",
  INVALID_USER:
    "Verification failed. Please try signing in and resend the verification email.",
};

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  const isError = Boolean(error);
  const errorMessage = error
    ? ERROR_MESSAGES[error] ??
      "Something went wrong. Please try again."
    : "";

  return (
    <AuthStatus
      icon={isError ? CircleAlert : MailCheck}
      tone={isError ? "error" : "success"}
      title={isError ? "This link didn't work" : "E-mail verified"}
      text={isError ? errorMessage : "Thanks! You can now sign in to your account."}
    >
      <Link href="/sign-in" className={buttonVariants()}>
        Go to sign in
      </Link>
    </AuthStatus>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
