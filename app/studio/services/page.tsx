import type { Metadata } from "next";
import { ServicesView } from "@/components/studio/services-view";

export const metadata: Metadata = { title: "Services · Morrow for shops" };

export default function ServicesPage() {
  return <ServicesView />;
}
