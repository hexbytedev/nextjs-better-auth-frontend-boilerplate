import { notFound } from "next/navigation";
import { ShopDetail } from "@/components/platform/shop-detail";

export default async function PlatformShopPage({
  params,
}: {
  params: Promise<{ shopID: string }>;
}) {
  const { shopID } = await params;
  const id = Number(shopID);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  return <ShopDetail shopId={id} />;
}
