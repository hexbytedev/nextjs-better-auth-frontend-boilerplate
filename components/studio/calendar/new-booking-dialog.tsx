"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { api, formatPrice, qk, useApi, type Client, type StaffView } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newClientToken } from "@/components/booking/client-token";
import { SlotPicker } from "@/components/booking/slot-picker";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, nativeSelectClass } from "@/components/studio/form-bits";
import { useDebounced } from "@/components/studio/use-debounced";
import { errorMessage, todayIn } from "./utils";

/** A booking for somebody who phoned in or walked in. Online rules don't apply. */
export function NewBookingDialog({
  staff,
  initialDate,
  onClose,
  onBooked,
}: {
  staff: StaffView[];
  initialDate: string;
  onClose: () => void;
  onBooked: (summary: string, date: string) => void;
}) {
  const { shop, shopId } = useStudioShop();
  const offers = useApi(qk.offers(shopId), () => api.workspace(shopId).offers());
  const active = (offers.data ?? []).filter((o) => o.active);
  const [offerIds, setOfferIds] = useState<number[]>([]);
  const [staffId, setStaffId] = useState<number | undefined>();
  const [when, setWhen] = useState<"slot" | "now">("slot");
  const [startsAt, setStartsAt] = useState("");
  const [client, setClient] = useState<Client | null>(null);
  const [search, setSearch] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Same token until the choice changes, so a retry books once.
  const [token, setToken] = useState(newClientToken);
  const q = useDebounced(search.trim());
  const matches = useApi(qk.clients(shopId, q), () => api.workspace(shopId).clients(q), {
    enabled: q.length > 1 && !client,
  });

  const today = todayIn(shop.timeZone);
  const total = active.filter((o) => offerIds.includes(o.id)).reduce((sum, o) => sum + o.priceCents, 0);

  function changed() {
    setToken(newClientToken());
    setError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!offerIds.length) return setError("Pick at least one service.");
    if (when === "slot" && !startsAt) return setError("Pick a time.");
    const name = client?.name ?? search.trim();
    if (!name) return setError("Who is the visit for?");
    setBusy(true);
    setError(null);
    try {
      // A walk-in starts in the minute that is running.
      const now = new Date();
      now.setUTCSeconds(0, 0);
      const booking = await api.workspace(shopId).book({
        ...(client ? { clientId: client.id } : { newClient: { name, phone: phone.trim() || undefined, email: email.trim() || undefined } }),
        offerIds,
        staffId,
        startsAt: when === "now" ? now.toISOString().replace(".000Z", "Z") : startsAt,
        note: note.trim() || undefined,
        clientToken: token,
      });
      onBooked(`${booking.customer.name}, ${booking.start} with ${booking.staff.name}`, booking.date);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>For a client who phoned in or walked in.</DialogDescription>
        </DialogHeader>
        <form id="nb-form" onSubmit={submit} className="grid min-w-0 gap-5">
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-1.5 text-sm font-medium">Services</legend>
            {active.map((o) => (
              <label key={o.id} className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={offerIds.includes(o.id)}
                  disabled={!offerIds.includes(o.id) && offerIds.length >= 6}
                  onChange={(e) => {
                    setOfferIds((ids) => (e.target.checked ? [...ids, o.id] : ids.filter((x) => x !== o.id)));
                    setStartsAt("");
                    changed();
                  }}
                />
                <span className="min-w-0 flex-1 truncate">{o.name}</span>
                <span className="tabular-nums">{formatPrice(o.priceCents, o.currency)}</span>
              </label>
            ))}
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="nb-staff">With</Label>
              <select id="nb-staff" className={nativeSelectClass} value={staffId ?? ""} onChange={(e) => { setStaffId(Number(e.target.value) || undefined); setStartsAt(""); changed(); }}>
                <option value="">Anyone free</option>
                {staff.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="nb-when">When</Label>
              <select id="nb-when" className={nativeSelectClass} value={when} onChange={(e) => { setWhen(e.target.value as "slot" | "now"); changed(); }}>
                <option value="slot">Pick a time</option>
                <option value="now">Walk-in, right now</option>
              </select>
            </div>
          </div>

          {when === "slot" && offerIds.length ? (
            <SlotPicker
              queryKey={(from) => qk.shopSlots(shopId, offerIds, from, 7, staffId)}
              load={(from, days) => api.workspace(shopId).slots({ offers: offerIds, date: from, days, staff: staffId })}
              minDate={initialDate > today ? initialDate : today}
              value={startsAt}
              onSelect={(slot) => { setStartsAt(slot.startsAt); changed(); }}
            />
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="nb-client">Client</Label>
            {client ? (
              <p className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                <span className="truncate">{client.name} {client.phone ? `· ${client.phone}` : ""}</span>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setClient(null); changed(); }}>Change</Button>
              </p>
            ) : (
              <>
                <Input id="nb-client" maxLength={100} autoComplete="off" placeholder="Name of a new or existing client" value={search} onChange={(e) => { setSearch(e.target.value); changed(); }} />
                {matches.data?.length ? (
                  <ul className="grid gap-1" aria-label="Existing clients">
                    {matches.data.slice(0, 5).map((c) => (
                      <li key={c.id}>
                        <Button type="button" size="sm" variant="outline" className="w-full justify-start" onClick={() => { setClient(c); changed(); }}>
                          {c.name} {c.phone ? `· ${c.phone}` : ""}
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input type="tel" aria-label="Phone of the new client" placeholder="Phone (optional)" value={phone} onChange={(e) => { setPhone(e.target.value); changed(); }} />
                  <Input type="email" aria-label="Email of the new client" placeholder="Email (optional)" value={email} onChange={(e) => { setEmail(e.target.value); changed(); }} />
                </div>
              </>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="nb-note">Note (optional)</Label>
            <Input id="nb-note" maxLength={500} value={note} onChange={(e) => { setNote(e.target.value); changed(); }} />
          </div>
          <ErrorNotice>{error}</ErrorNotice>
        </form>
        <DialogFooter>
          <span className="mr-auto text-sm text-muted-foreground">{total ? `${formatPrice(total)} incl. VAT` : ""}</span>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="nb-form" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Book
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
