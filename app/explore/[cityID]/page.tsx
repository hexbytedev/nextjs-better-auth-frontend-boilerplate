import type { Metadata } from "next";
import { Suspense } from "react";
import { CityResults } from "@/components/discovery/city-results";

export const metadata: Metadata = {
  title: "Find a shop · Morrow",
  description: "Compare shops, prices incl. VAT and the next free appointment in your city.",
};

export default async function CityPage({ params }: { params: Promise<{ cityID: string }> }) {
  const { cityID } = await params;
  return (
    <Suspense fallback={null}>
      <CityResults cityId={decodeURIComponent(cityID)} />
    </Suspense>
  );
}
