import type { Metadata } from "next";
import { TeamView } from "@/components/studio/team/team-view";

export const metadata: Metadata = { title: "Team · Morrow for shops" };

export default function TeamPage() {
  return <TeamView />;
}
