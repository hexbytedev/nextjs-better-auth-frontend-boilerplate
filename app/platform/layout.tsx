import type { Metadata } from "next";
import { PlatformNav } from "@/components/platform/platform-nav";

export const metadata: Metadata = {
  title: "Platform · Morrow",
};

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <p className="text-sm font-semibold">Morrow platform</p>
        <PlatformNav />
      </div>
      {children}
    </div>
  );
}
