"use client";

import { cn } from "@/lib/utils";

/**
 * Six code boxes drawn over one real input, so paste, SMS/email autofill and
 * screen readers behave as for any text field.
 */
export function OtpInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
}) {
  return (
    <div className="group/otp relative grid grid-cols-6 gap-1.5 sm:gap-2.5">
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "grid h-[54px] place-items-center rounded-lg border bg-card text-[22px] font-[650] tabular-nums sm:h-[60px] sm:text-[26px]",
            invalid && "border-destructive",
            i === Math.min(value.length, 5) && "group-focus-within/otp:border-ring group-focus-within/otp:ring-3 group-focus-within/otp:ring-ring/30"
          )}
        >
          {value[i]}
        </span>
      ))}
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-invalid={invalid || undefined}
        required
        className="absolute inset-0 size-full cursor-text text-base opacity-0"
      />
    </div>
  );
}
