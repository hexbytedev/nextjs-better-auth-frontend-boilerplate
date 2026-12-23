import type { Metadata } from "next";
import { AvailabilityView } from "@/components/studio/availability-view";

export const metadata: Metadata = { title: "Availability · Morrow for shops" };

export default function AvailabilityPage() {
  return <AvailabilityView />;
}
