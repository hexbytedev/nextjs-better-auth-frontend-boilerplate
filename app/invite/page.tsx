import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteView } from "@/components/staff/invite-view";

export const metadata: Metadata = { title: "Your invitation · Morrow" };

export default function InvitePage() {
  return (
    <Suspense fallback={null}>
      <InviteView />
    </Suspense>
  );
}
