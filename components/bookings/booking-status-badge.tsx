import { Badge } from "@/components/ui/badge";
import type { CustomerBooking } from "@/lib/api";

type Variant = "default" | "secondary" | "destructive" | "outline";

function describe(booking: Pick<CustomerBooking, "status" | "cancelledBy">): { label: string; variant: Variant } {
  switch (booking.status) {
    case "confirmed":
      return { label: "Confirmed", variant: "secondary" };
    case "checked-in":
      return { label: "Checked in", variant: "default" };
    case "in-service":
      return { label: "In service", variant: "default" };
    case "completed":
      return { label: "Completed", variant: "outline" };
    case "cancelled":
      return {
        label:
          booking.cancelledBy === "shop"
            ? "Cancelled by the shop"
            : booking.cancelledBy === "customer"
              ? "Cancelled by you"
              : "Cancelled",
        variant: "destructive",
      };
    case "no-show":
      return { label: "Missed", variant: "destructive" };
    default:
      return { label: booking.status, variant: "outline" };
  }
}

export function BookingStatusBadge({ booking }: { booking: Pick<CustomerBooking, "status" | "cancelledBy"> }) {
  const { label, variant } = describe(booking);
  return <Badge variant={variant}>{label}</Badge>;
}
