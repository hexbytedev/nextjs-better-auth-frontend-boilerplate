"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, qk, useApi } from "@/lib/api";
import { ErrorState } from "@/components/discovery/states";

/** Where each role starts. Nobody picks a role: the server sets it. */
const HOME: Record<string, string> = {
  customer: "/explore",
  shop_owner: "/studio",
  staff: "/staff",
  platform: "/platform",
};

/** After sign-in: ask who this is (the first call creates the account) and go there. */
export function RoleHome() {
  const router = useRouter();
  const { data, error, reload } = useApi(qk.me(), api.me.get);

  useEffect(() => {
    if (data) router.replace(HOME[data.role] ?? "/explore");
  }, [data, router]);

  return (
    <div className="mx-auto grid w-full max-w-lg flex-1 place-content-center px-4 py-12">
      {error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Opening Morrow…
        </p>
      )}
    </div>
  );
}
