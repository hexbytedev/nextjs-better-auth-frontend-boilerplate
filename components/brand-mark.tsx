import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={cn("size-8.5 shrink-0", className)} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="12" fill="#173e34" />
      <path d="M10.5 28.5V15.2c0-2 2.4-3 3.8-1.5L20 19.6l5.7-5.9c1.4-1.5 3.8-.5 3.8 1.5v13.3" fill="none" stroke="#f8f6f1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="28.6" r="2.1" fill="#d58669" />
    </svg>
  );
}
