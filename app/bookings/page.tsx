import type { Metadata } from "next";
import { BookingsList } from "@/components/bookings/bookings-list";

export const metadata: Metadata = {
  title: "My appointments · Morrow",
  description: "Your upcoming and past visits at every shop you have booked on Morrow.",
};

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { tab } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <BookingsList initialTab={tab === "past" ? "past" : "upcoming"} />
    </main>
  );
}
