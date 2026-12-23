import { formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Month over day, from the shop-local date ("2026-12-19"). */
export function DateTile({ date, muted = false, className }: { date: string; muted?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl border leading-none",
        muted ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground border-transparent",
        className
      )}
    >
      <span className="text-[0.7rem] font-medium tracking-wide uppercase">{formatDate(date, { month: "short" })}</span>
      <span className="mt-1 font-heading text-xl font-semibold">{formatDate(date, { day: "numeric" }).replace(".", "")}</span>
    </span>
  );
}
