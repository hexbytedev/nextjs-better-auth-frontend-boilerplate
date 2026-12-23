import type { Metadata } from "next";
import { ApplyFlow } from "@/components/studio/apply/apply-flow";

export const metadata: Metadata = {
  title: "Apply as a shop · Morrow",
  description: "Apply to list your salon or barbershop on Morrow.",
};

export default function ApplyPage() {
  return <ApplyFlow />;
}
