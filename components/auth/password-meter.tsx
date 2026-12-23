import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const WEAK_PASSWORD = "Choose a password with at least 10 characters, upper and lower case letters and a number.";

const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ["At least 10 characters", (p) => p.length >= 10],
  ["Upper and lower case letters", (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ["At least one number", (p) => /\d/.test(p)],
];

const METER_COLORS = ["bg-destructive", "bg-[#d9a14a]", "bg-sage", "bg-sage-ink"];
const METER_LABELS = ["Weak", "Fair", "Good", "Strong"];

/** Four bars: one for having typed anything, one more per rule met. */
export function PasswordMeter({ password }: { password: string }) {
  const passed = PASSWORD_RULES.filter(([, test]) => test(password)).length;
  const score = password ? Math.max(1, passed + (passed === 3 ? 1 : 0)) : 0;

  return (
    <div className="grid gap-2" id="password-rules">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {METER_COLORS.map((color, i) => (
          <i key={color} className={cn("h-1 rounded-full bg-border", i < score && METER_COLORS[score - 1])} />
        ))}
      </div>
      <p className="text-xs font-[650] text-muted-foreground" aria-live="polite">
        {score ? METER_LABELS[score - 1] : "Choose a password"}
      </p>
      <ul className="grid gap-1 text-xs text-muted-foreground" aria-label="Password rules">
        {PASSWORD_RULES.map(([label, test]) => (
          <li key={label} className={cn("flex items-center gap-2", test(password) && "text-sage-ink")}>
            <Check className={cn("size-3.5", !test(password) && "opacity-40")} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function isStrongPassword(password: string): boolean {
  return PASSWORD_RULES.every(([, test]) => test(password));
}
