import type { Metadata } from "next";
import { ClientsView } from "@/components/studio/clients-view";

export const metadata: Metadata = { title: "Clients · Morrow for shops" };

export default function ClientsPage() {
  return <ClientsView />;
}
