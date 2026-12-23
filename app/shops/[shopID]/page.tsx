import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopProfile } from "@/components/discovery/shop-profile";

export const metadata: Metadata = { title: "Shop · Morrow" };

export default async function ShopRoute({ params }: { params: Promise<{ shopID: string }> }) {
  const { shopID } = await params;
  return (
    <Suspense fallback={null}>
      <ShopProfile shopId={shopID} />
    </Suspense>
  );
}
