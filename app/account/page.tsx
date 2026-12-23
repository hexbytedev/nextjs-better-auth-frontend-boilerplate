import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";

export const metadata: Metadata = { title: "Account · Morrow" };

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <AccountSettings />
    </div>
  );
}
