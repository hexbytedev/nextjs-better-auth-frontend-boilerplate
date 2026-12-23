import type { Metadata } from "next";

import { CalendarView } from "@/components/studio/calendar/calendar-view";

export const metadata: Metadata = {
  title: "Calendar · Morrow for shops",
  description: "Your shop's team schedule and order queue.",
};

export default function StudioCalendarPage() {
  return <CalendarView />;
}
