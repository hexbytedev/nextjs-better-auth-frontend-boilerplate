import type { Metadata } from "next";
import { StaffVisits } from "@/components/staff/staff-visits";

export const metadata: Metadata = { title: "My visits · Morrow" };

export default function StaffPage() {
  return <StaffVisits />;
}
