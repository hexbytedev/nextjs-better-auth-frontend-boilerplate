import type { Metadata } from "next";
import { Suspense } from "react";
import { BookFlow } from "@/components/booking/book-flow";

export const metadata: Metadata = { title: "Book a visit · Morrow" };

export default async function BookRoute({ params }: { params: Promise<{ shopID: string }> }) {
  const { shopID } = await params;
  return (
    <Suspense fallback={null}>
      <BookFlow shopId={shopID} />
    </Suspense>
  );
}
