"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";
import { api, formatPrice, qk, useApi, type CatalogService, type Offer } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, Field, describedBy, fieldErrorsOf, nativeSelectClass, studioErrorMessage } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";
import { EmptyState, LoadingBlock } from "@/components/studio/calendar/states";
import { cn } from "@/lib/utils";

/** 10 to 180 minutes in steps of 5, as the backend requires. */
const DURATIONS = Array.from({ length: 35 }, (_, i) => 10 + i * 5);

export function ServicesView() {
  const { shopId } = useStudioShop();
  const offers = useApi(qk.offers(shopId), () => api.workspace(shopId).offers());
  const catalog = useApi(qk.catalog(), api.catalog.catalog);
  const [editing, setEditing] = useState<Offer | "new" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = offers.data ?? [];
  const taken = new Set(list.map((o) => o.catalogServiceId));
  const available = (catalog.data ?? []).filter((s) => !taken.has(s.id));

  async function toggle(offer: Offer, active: boolean) {
    setBusyId(offer.id);
    setError(null);
    try {
      await api.workspace(shopId).setOfferActive(offer.id, active);
    } catch (err) {
      setError(studioErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Shop workspace · Services"
        title="Your menu"
        sub="Booked visits keep the name, price and duration they were booked with."
        actions={
          <Button onClick={() => setEditing("new")} disabled={!available.length}>
            <Plus aria-hidden="true" /> Add service
          </Button>
        }
      />
      <ErrorNotice>{error ?? (offers.error ? studioErrorMessage(offers.error) : null)}</ErrorNotice>
      {!offers.data ? (
        offers.error ? null : <LoadingBlock label="Loading your menu…" />
      ) : !list.length ? (
        <EmptyState title="No services yet">Customers can book once you list at least one.</EmptyState>
      ) : (
        <Card>
          <CardContent>
            <ul className="divide-y">
              {list.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className={cn("min-w-0 flex-1", !o.active && "text-muted-foreground")}>
                    <span className="block truncate font-medium">{o.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {o.durationMinutes} min{o.description ? ` · ${o.description}` : ""}
                    </span>
                  </span>
                  <strong className="tabular-nums">{formatPrice(o.priceCents, o.currency)}</strong>
                  <Switch
                    checked={o.active}
                    disabled={busyId === o.id}
                    onCheckedChange={(active) => toggle(o, active)}
                    aria-label={`${o.name} is bookable`}
                  />
                  <Button variant="ghost" size="icon" aria-label={`Edit ${o.name}`} onClick={() => setEditing(o)}>
                    <Pencil aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {editing ? (
        <OfferDialog
          shopId={shopId}
          offer={editing === "new" ? null : editing}
          available={available}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function OfferDialog({
  shopId,
  offer,
  available,
  onClose,
}: {
  shopId: number;
  offer: Offer | null;
  available: CatalogService[];
  onClose: () => void;
}) {
  const [serviceId, setServiceId] = useState(offer?.catalogServiceId ?? "");
  const [name, setName] = useState(offer?.name ?? "");
  const [price, setPrice] = useState(offer ? (offer.priceCents / 100).toFixed(2) : "");
  const [duration, setDuration] = useState(offer?.durationMinutes ?? 30);
  const [description, setDescription] = useState(offer?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  function pick(id: string) {
    setServiceId(id);
    const service = available.find((s) => s.id === id);
    if (!service) return;
    setName(service.name);
    setPrice((service.suggestedPriceCents / 100).toFixed(2));
    setDuration(service.durationMinutes);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const priceCents = Math.round(Number(price.replace(",", ".")) * 100);
    if (!Number.isFinite(priceCents) || priceCents < 0) return setError("Enter a price like 35,00.");
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const body = { catalogServiceId: serviceId, name: name.trim(), priceCents, durationMinutes: duration, description: description.trim() };
      if (offer) await api.workspace(shopId).updateOffer(offer.id, body);
      else await api.workspace(shopId).addOffer(body);
      onClose();
    } catch (err) {
      setFields(fieldErrorsOf(err));
      setError(studioErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{offer ? `Edit ${offer.name}` : "Add a service"}</DialogTitle>
          <DialogDescription>Prices include VAT.</DialogDescription>
        </DialogHeader>
        <form id="offer-form" onSubmit={submit} className="grid gap-4">
          {offer ? null : (
            <Field id="of-service" label="Service" error={fields.catalogServiceId}>
              <select id="of-service" required className={nativeSelectClass} value={serviceId} onChange={(e) => pick(e.target.value)}>
                <option value="">Choose from the catalog…</option>
                {[...new Set(available.map((s) => s.category))].map((c) => (
                  <optgroup key={c} label={c}>
                    {available.filter((s) => s.category === c).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </Field>
          )}
          <Field id="of-name" label="Name on your menu" error={fields.name}>
            <Input {...describedBy("of-name", fields.name)} required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="of-price" label="Price (€)" error={fields.priceCents}>
              <Input {...describedBy("of-price", fields.priceCents)} required inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
            <Field id="of-duration" label="Duration" error={fields.durationMinutes}>
              <select id="of-duration" className={nativeSelectClass} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {DURATIONS.map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </Field>
          </div>
          <Field id="of-desc" label="Description" optional error={fields.description}>
            <Textarea {...describedBy("of-desc", fields.description)} maxLength={140} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <ErrorNotice>{error}</ErrorNotice>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="offer-form" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {offer ? "Save changes" : "Add service"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
