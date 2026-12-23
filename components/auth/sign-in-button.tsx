"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogIn } from "lucide-react";
import type { ButtonProps } from "./types";

export function SignInButton({
  redirectUrl = "/sign-in",
  children,
}: ButtonProps) {
  return (
    <Link href={redirectUrl}>
      {children ?? (
        <Button variant="default" size="sm">
          <LogIn className="hidden sm:block" aria-hidden="true" />
          Sign In
        </Button>
      )}
    </Link>
  );
}
