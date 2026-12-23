import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreHome } from "@/components/discovery/explore-home";

export const metadata: Metadata = {
  title: "Discover salons in Germany · Morrow",
  description:
    "Compare and book hair, nails, skin, massage and brow appointments at independent shops.",
};

export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <ExploreHome />
    </Suspense>
  );
}
