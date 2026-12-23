"use client";

import type { CatalogService, City } from "@/lib/api";
import { cn } from "@/lib/utils";

export const selectClass =
  "h-12 w-full text-base rounded-lg border border-input bg-card px-3.5 outline-none transition-[color,box-shadow] hover:border-[#c4cec5] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

export const isLive = (city: City) => city.status === "live";

/** Native select of cities; coming-soon cities are listed but disabled. */
export function CitySelect({
  id,
  cities,
  value,
  onChange,
  className,
  ...rest
}: {
  id: string;
  cities: City[];
  value: string;
  onChange: (cityId: string) => void;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <select
      id={id}
      className={cn(selectClass, className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    >
      {cities.map((c) => (
        <option key={c.id} value={c.id} disabled={!isLive(c)}>
          {c.name}
          {isLive(c) ? "" : " (coming soon)"}
        </option>
      ))}
    </select>
  );
}

/** Native select of the city's services, grouped by category. */
export function ServiceSelect({
  id,
  services,
  categories,
  category,
  value,
  onChange,
  anyLabel = "Any treatment",
  className,
  ...rest
}: {
  disabled?: boolean;
  id: string;
  services: CatalogService[];
  categories: string[];
  /** Only show this category ("All" for every one). */
  category: string;
  value: string;
  onChange: (serviceId: string) => void;
  anyLabel?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const list = services.filter((s) => category === "All" || s.category === category);
  return (
    <select
      id={id}
      className={cn(selectClass, className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    >
      <option value="">{anyLabel}</option>
      {categories.map((c) => {
        const inCat = list.filter((s) => s.category === c);
        if (!inCat.length) return null;
        return (
          <optgroup key={c} label={c}>
            {inCat.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </select>
  );
}

/** Category filter as toggle chips. */
export function CategoryChips({
  categories,
  value,
  onChange,
  label = "Category",
}: {
  categories: string[];
  value: string;
  onChange: (category: string) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {["All", ...categories].map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className={cn(
            "h-8 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
            value === c
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background hover:bg-muted"
          )}
        >
          {c === "All" ? "Everything" : c}
        </button>
      ))}
    </div>
  );
}
