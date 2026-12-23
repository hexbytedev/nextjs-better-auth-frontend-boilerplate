import type { Metadata } from "next";
import { BookingDetail } from "@/components/bookings/booking-detail";

export const metadata: Metadata = {
  title: "Appointment · Morrow",
};

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <BookingDetail id={id} />
    </main>
  );
}
