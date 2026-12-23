import type { Metadata } from "next";
import { SettingsView } from "@/components/studio/settings-view";

export const metadata: Metadata = { title: "Settings · Morrow for shops" };

export default function SettingsPage() {
  return <SettingsView />;
}
