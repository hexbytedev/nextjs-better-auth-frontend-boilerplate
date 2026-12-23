"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { api, qk, useApi, type DayHours, type StaffView } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SlotPicker } from "@/components/booking/slot-picker";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, Field, SuccessNotice, nativeSelectClass, studioErrorMessage } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";
import { EmptyState, LoadingBlock } from "@/components/studio/calendar/states";
import { DAYS, formatDayMedium, todayIn } from "@/components/studio/calendar/utils";

export function AvailabilityView() {
  const { shopId } = useStudioShop();
  const staff = useApi(qk.staff(shopId), () => api.workspace(shopId).staff());
  const [staffId, setStaffId] = useState<number | null>(null);
  const member = staff.data?.find((s) => s.id === staffId) ?? staff.data?.[0];

  return (
    <>
      <PageHead
        eyebrow="Shop workspace · Availability"
        title="Availability"
        sub="Free times come from weekly hours, service length, booked visits and blocked times."
      />
      <ErrorNotice>{staff.error ? studioErrorMessage(staff.error) : null}</ErrorNotice>
      {!staff.data ? (
        staff.error ? null : <LoadingBlock label="Loading your team…" />
      ) : member ? (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Team member">
            {staff.data.map((s) => (
              <Button key={s.id} size="sm" variant={s.id === member.id ? "default" : "outline"} aria-pressed={s.id === member.id} onClick={() => setStaffId(s.id)}>
                {s.name}
                {s.active ? "" : " (off)"}
              </Button>
            ))}
          </div>
          <HoursCard key={member.id} shopId={shopId} member={member} />
        </>
      ) : (
        <EmptyState title="No team members yet">Add someone under Team first.</EmptyState>
      )}
      <BlockedCard staff={staff.data ?? []} />
      <RulesCard />
      <PreviewCard staff={member} />
    </>
  );
}

type Week = Record<string, Omit<DayHours, "day"> & { on: boolean }>;

function HoursCard({ shopId, member }: { shopId: number; member: StaffView }) {
  const [week, setWeek] = useState<Week>(() =>
    Object.fromEntries(
      DAYS.map((d) => {
        const h = member.hours.find((x) => x.day === d.key);
        return [d.key, { on: Boolean(h), starts: h?.starts ?? "09:00", ends: h?.ends ?? "18:00", breakStarts: h?.breakStarts ?? "", breakEnds: h?.breakEnds ?? "" }];
      })
    )
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (day: string, patch: Partial<Week[string]>) => {
    setSaved(false);
    setWeek((w) => ({ ...w, [day]: { ...w[day], ...patch } }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const hours: DayHours[] = DAYS.filter((d) => week[d.key].on).map((d) => {
      const { starts, ends, breakStarts, breakEnds } = week[d.key];
      return { day: d.key, starts, ends, ...(breakStarts || breakEnds ? { breakStarts, breakEnds } : {}) };
    });
    try {
      await api.workspace(shopId).setStaffHours(member.id, hours);
      setSaved(true);
    } catch (err) {
      const fields = err instanceof Error && "fields" in err ? Object.entries((err as { fields?: object }).fields ?? {}) : [];
      setError(fields.length ? fields.map(([k, v]) => `${k}: ${v}`).join(" · ") : studioErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{member.name}&apos;s week</CardTitle>
        <CardDescription>A day that is off has no free times. Leave both break fields empty for no break.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3">
          {DAYS.map((d) => {
            const v = week[d.key];
            return (
              <div key={d.key} className="flex flex-wrap items-center gap-3 border-b pb-3 text-sm">
                <label className="flex w-32 items-center gap-2 font-medium">
                  <Switch checked={v.on} onCheckedChange={(on) => set(d.key, { on })} />
                  {d.long}
                </label>
                {v.on ? (
                  <>
                    <span className="flex items-center gap-1.5">
                      <Input type="time" required className="w-36" aria-label={`${d.long} starts`} value={v.starts} onChange={(e) => set(d.key, { starts: e.target.value })} />
                      –
                      <Input type="time" required className="w-36" aria-label={`${d.long} ends`} value={v.ends} onChange={(e) => set(d.key, { ends: e.target.value })} />
                    </span>
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      Break
                      <Input type="time" className="w-36" aria-label={`${d.long} break starts`} value={v.breakStarts} onChange={(e) => set(d.key, { breakStarts: e.target.value })} />
                      –
                      <Input type="time" className="w-36" aria-label={`${d.long} break ends`} value={v.breakEnds} onChange={(e) => set(d.key, { breakEnds: e.target.value })} />
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Day off</span>
                )}
              </div>
            );
          })}
          <ErrorNotice>{error}</ErrorNotice>
          <SuccessNotice>{saved ? "Hours saved." : ""}</SuccessNotice>
          <Button type="submit" disabled={busy} className="w-fit">
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Save hours
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function BlockedCard({ staff }: { staff: StaffView[] }) {
  const { shop, shopId } = useStudioShop();
  const blocked = useApi(qk.blocked(shopId), () => api.workspace(shopId).blockedTimes());
  const today = todayIn(shop.timeZone);
  const empty = { staffId: "", date: today, starts: "", ends: "", label: "" };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(studioErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      api.workspace(shopId).block({
        staffId: form.staffId ? Number(form.staffId) : null,
        date: form.date,
        starts: form.starts,
        ends: form.ends,
        label: form.label.trim(),
      })
    );
    if (ok) setForm(empty);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Days off and blocked times</CardTitle>
        <CardDescription>Visits that are already booked stay.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-5">
          <Field id="bl-staff" label="Who">
            <select id="bl-staff" className={nativeSelectClass} value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })}>
              <option value="">Whole shop</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field id="bl-date" label="Date">
            <Input id="bl-date" type="date" required min={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field id="bl-from" label="From" optional>
            <Input id="bl-from" type="time" required={Boolean(form.ends)} value={form.starts} onChange={(e) => setForm({ ...form, starts: e.target.value })} />
          </Field>
          <Field id="bl-to" label="To" optional>
            <Input id="bl-to" type="time" required={Boolean(form.starts)} value={form.ends} onChange={(e) => setForm({ ...form, ends: e.target.value })} />
          </Field>
          <Field id="bl-label" label="Label" optional>
            <Input id="bl-label" maxLength={60} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </Field>
          <p className="text-xs text-muted-foreground sm:col-span-4">No times blocks the whole day.</p>
          <Button type="submit" disabled={busy}>Block</Button>
        </form>
        <ErrorNotice>{error ?? (blocked.error ? studioErrorMessage(blocked.error) : null)}</ErrorNotice>
        {blocked.data?.length ? (
          <ul className="divide-y text-sm">
            {blocked.data.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{formatDayMedium(b.date)}</span> · {b.starts ? `${b.starts}–${b.ends}` : "All day"} ·{" "}
                  {b.staffId === null ? "Whole shop" : (staff.find((s) => s.id === b.staffId)?.name ?? "Team member")} · {b.label}
                </span>
                <Button variant="ghost" size="icon" disabled={busy} aria-label={`Remove ${b.label} on ${b.date}`} onClick={() => run(() => api.workspace(shopId).unblock(b.id))}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing blocked from today on.</p>
        )}
      </CardContent>
    </Card>
  );
}

const RULES: ["slotMinutes" | "bufferMinutes" | "horizonDays", string, number[], string][] = [
  ["slotMinutes", "Visits start every", [15, 30, 60], "minutes"],
  ["bufferMinutes", "Break after each visit", [0, 5, 10, 15], "minutes"],
  ["horizonDays", "Customers can book ahead", [30, 60, 90], "days"],
];

function RulesCard() {
  const { shop, shopId, reload } = useStudioShop();
  const [rules, setRules] = useState({
    slotMinutes: shop.slotMinutes,
    bufferMinutes: shop.bufferMinutes,
    horizonDays: shop.horizonDays,
    sameDayBookings: shop.sameDayBookings,
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      await api.workspace(shopId).updateRules(rules);
      setSaved(true);
      reload();
    } catch (err) {
      setError(studioErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking rules</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {RULES.map(([key, label, options, unit]) => (
              <Field key={key} id={`ru-${key}`} label={label}>
                <select id={`ru-${key}`} className={nativeSelectClass} value={rules[key]} onChange={(e) => setRules({ ...rules, [key]: Number(e.target.value) })}>
                  {options.map((n) => <option key={n} value={n}>{n} {unit}</option>)}
                </select>
              </Field>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={rules.sameDayBookings} onCheckedChange={(sameDayBookings) => setRules({ ...rules, sameDayBookings })} />
            Customers can book for today
          </label>
          <ErrorNotice>{error}</ErrorNotice>
          <SuccessNotice>{saved ? "Rules saved." : ""}</SuccessNotice>
          <Button type="submit" disabled={busy} className="w-fit">Save rules</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PreviewCard({ staff }: { staff?: StaffView }) {
  const { shop, shopId } = useStudioShop();
  const offers = useApi(qk.offers(shopId), () => api.workspace(shopId).offers());
  const active = (offers.data ?? []).filter((o) => o.active);
  const [offerId, setOfferId] = useState<number | null>(null);
  const offer = active.find((o) => o.id === offerId) ?? active[0];
  // The backend answers free times for live shops only.
  const live = shop.status === "live";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preview free times</CardTitle>
        <CardDescription>
          {staff ? `What you can book with ${staff.name}. Online customers also get the notice and same-day rules.` : "Add a team member first."}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!live ? (
          <p className="text-sm text-muted-foreground">Free times show once your shop is live.</p>
        ) : !offer || !staff ? (
          <p className="text-sm text-muted-foreground">You need a service and a team member.</p>
        ) : (
          <>
            <Field id="pv-offer" label="Service">
              <select id="pv-offer" className={nativeSelectClass} value={offer.id} onChange={(e) => setOfferId(Number(e.target.value))}>
                {active.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.durationMinutes} min</option>)}
              </select>
            </Field>
            <SlotPicker
              queryKey={(from) => qk.shopSlots(shopId, [offer.id], from, 7, staff.id)}
              load={(from, days) => api.workspace(shopId).slots({ offers: [offer.id], date: from, days, staff: staff.id })}
              minDate={todayIn(shop.timeZone)}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
