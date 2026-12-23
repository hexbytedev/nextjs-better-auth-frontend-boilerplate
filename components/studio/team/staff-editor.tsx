"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import { api, ApiError, type StaffView } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { selectClass } from "@/components/studio/calendar/states";
import { DAYS, errorMessage, TIMES } from "@/components/studio/calendar/utils";

const FIELD_LABEL: Record<string, string> = {
  name: "Name",
  jobTitle: "Job title",
  skills: "Skills",
  days: "Working days",
  starts: "Starts",
  ends: "Ends",
};

export function StaffEditor({
  shopId,
  existing,
  categories,
  offersByCategory,
  onClose,
  onSaved,
}: {
  shopId: number;
  /** null: add a new team member. */
  existing: StaffView | null;
  categories: string[];
  offersByCategory: Record<string, string[]>;
  onClose: () => void;
  onSaved: (member: StaffView, created: boolean) => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [jobTitle, setJobTitle] = useState(existing?.jobTitle ?? "");
  const [skills, setSkills] = useState<string[]>(existing?.skills ?? []);
  const [days, setDays] = useState<string[]>(["mon", "tue", "wed", "thu", "fri", "sat"]);
  const [starts, setStarts] = useState("09:00");
  const [ends, setEnds] = useState("18:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  async function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    const problem = !trimmed
      ? "Give them a name."
      : !skills.length
        ? "Pick at least one skill."
        : !existing && !days.length
          ? "Pick at least one working day."
          : !existing && ends <= starts
            ? "The end time must be after the start time."
            : "";
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const ws = api.workspace(shopId);
      const body = { name: trimmed, jobTitle: jobTitle.trim() || "Specialist", skills };
      const saved = existing
        ? await ws.updateStaff(existing.id, body)
        : await ws.addStaff({ ...body, days, starts, ends });
      onSaved(saved, !existing);
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields);
      setError(
        err instanceof ApiError && err.fields
          ? "Please check the highlighted fields."
          : errorMessage(err)
      );
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (key: string) =>
    fieldErrors[key] ? (
      <p id={`tm-${key}-err`} className="text-xs text-destructive">
        {FIELD_LABEL[key] ?? key}: {fieldErrors[key]}
      </p>
    ) : null;

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existing ? `Edit ${existing.name}` : "Add team member"}</DialogTitle>
          <DialogDescription>
            {existing
              ? "Hours and breaks live under Availability."
              : "They can be booked as soon as you save."}
          </DialogDescription>
        </DialogHeader>
        <form id="tm-form" className="grid gap-4" onSubmit={submit} noValidate>
          <div className="grid gap-1.5">
            <Label htmlFor="tm-name">Full name</Label>
            <Input
              id="tm-name"
              required
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name) || undefined}
              aria-describedby={fieldErrors.name ? "tm-name-err" : undefined}
              autoFocus
            />
            {fieldError("name")}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="tm-role">Job title</Label>
            <Input
              id="tm-role"
              maxLength={50}
              value={jobTitle}
              placeholder="e.g. Senior barber"
              onChange={(e) => setJobTitle(e.target.value)}
            />
            {fieldError("jobTitle")}
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-medium">Skills — treatments they can offer</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {categories.map((c) => {
                const offers = offersByCategory[c] ?? [];
                return (
                  <label
                    key={c}
                    className="flex cursor-pointer items-start gap-2 rounded-xl border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-[var(--primary)]"
                      checked={skills.includes(c)}
                      onChange={() => setSkills(toggle(skills, c))}
                    />
                    <span className="min-w-0">
                      <span className="font-medium">{c}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {offers.length ? offers.join(", ") : "No services on your menu yet"}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {fieldError("skills")}
          </fieldset>
          {existing ? null : (
            <>
              <fieldset className="grid gap-2">
                <legend className="mb-1.5 text-sm font-medium">Working days</legend>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => (
                    <label
                      key={d.key}
                      className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-2.5 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary/5"
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--primary)]"
                        checked={days.includes(d.key)}
                        onChange={() => setDays(toggle(days, d.key))}
                        aria-label={d.long}
                      />
                      {d.short}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  These hours apply to every working day — fine-tune days and breaks under Availability.
                </p>
                {fieldError("days")}
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="tm-start">Starts</Label>
                  <select id="tm-start" className={selectClass} value={starts} onChange={(e) => setStarts(e.target.value)}>
                    {TIMES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {fieldError("starts")}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="tm-end">Ends</Label>
                  <select id="tm-end" className={selectClass} value={ends} onChange={(e) => setEnds(e.target.value)}>
                    {TIMES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {fieldError("ends")}
                </div>
              </div>
            </>
          )}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="tm-form" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {existing ? "Save changes" : "Add team member"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
