import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

const TONES = {
  success: "bg-sage-pale text-sage-ink",
  warn: "bg-peach-pale text-peach-ink",
  error: "bg-danger-pale text-destructive",
};

/** Single centred message: the prototype's status layout. `children` are the actions. */
export function AuthStatus({
  icon: Icon,
  tone = "success",
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  title: string;
  text: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="px-[clamp(20px,4vw,48px)] py-5">
        <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
          <BrandMark className="size-8" />
          Morrow
        </Link>
      </header>
      <main className="grid flex-1 place-items-center px-5 pt-6 pb-12">
        <div className="grid w-full max-w-[520px] justify-items-center gap-3.5 text-center">
          <span className={cn("mb-1.5 grid size-18 place-items-center rounded-[22px]", TONES[tone])}>
            <Icon className="size-8" aria-hidden="true" />
          </span>
          <h1 className="font-editorial text-[clamp(28px,3.4vw,38px)] leading-[1.12] font-[450] tracking-[-0.015em]">{title}</h1>
          <p className="max-w-[460px] text-muted-foreground [&_strong]:font-[650] [&_strong]:break-words [&_strong]:text-foreground">
            {text}
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2.5">{children}</div>
        </div>
      </main>
    </div>
  );
}
