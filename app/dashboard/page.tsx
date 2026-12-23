import type { Metadata } from "next";
import { RoleHome } from "@/components/role-home";

export const metadata: Metadata = { title: "Morrow" };

export default function DashboardPage() {
  return <RoleHome />;
}
