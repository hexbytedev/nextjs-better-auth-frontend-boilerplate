"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { api, qk, useApi, type ShopProfileRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, Field, LEGAL_FORMS, SuccessNotice, describedBy, fieldErrorsOf, nativeSelectClass, studioErrorMessage } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";

export function SettingsView() {
  return (
    <>
      <PageHead eyebrow="Shop workspace · Settings" title="Shop settings" />
      <ProfileCard />
      <PoliciesCard />
      <PayoutCard />
    </>
  );
}

/** Saving state shared by the two forms. */
function useSave() {
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function save(e: FormEvent, action: () => Promise<unknown>, done: () => void) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError(null);
    setFields({});
    try {
      await action();
      setSaved(true);
      done();
    } catch (err) {
      setFields(fieldErrorsOf(err));
      setError(studioErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return { busy, saved, error, fields, save };
}

const PROFILE_FIELDS: [keyof ShopProfileRequest, string, Partial<React.ComponentProps<typeof Input>>][] = [
  ["name", "Shop name", { required: true, minLength: 2, maxLength: 60 }],
  ["tagline", "Tagline", { maxLength: 140 }],
  ["street", "Street and number", { required: true, maxLength: 200 }],
  ["postcode", "Postcode", { required: true, pattern: "\\d{5}", maxLength: 5 }],
  ["district", "District", { required: true, minLength: 2, maxLength: 100 }],
  ["phone", "Phone", { type: "tel" }],
  ["email", "Email", { type: "email", maxLength: 100 }],
  ["website", "Website", { maxLength: 200 }],
];

function ProfileCard() {
  const { shop, shopId, reload } = useStudioShop();
  const cities = useApi(qk.cities(), api.catalog.cities);
  const [form, setForm] = useState<ShopProfileRequest>(() => ({
    name: shop.name,
    tagline: shop.tagline,
    street: shop.street,
    postcode: shop.postcode,
    cityId: shop.cityId,
    district: shop.district,
    phone: shop.phone,
    email: shop.email,
    website: shop.website,
  }));
  const { busy, saved, error, fields, save } = useSave();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shop profile</CardTitle>
        <CardDescription>Shown on your Morrow page.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => save(e, () => api.workspace(shopId).updateProfile(form), reload)}>
          {PROFILE_FIELDS.map(([key, label, props]) => (
            <Field key={key} id={`sp-${key}`} label={label} error={fields[key]}>
              <Input {...props} {...describedBy(`sp-${key}`, fields[key])} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </Field>
          ))}
          <Field id="sp-city" label="City" error={fields.cityId}>
            <select id="sp-city" className={nativeSelectClass} value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value })}>
              {(cities.data ?? []).filter((c) => c.status === "live").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div className="grid gap-2 sm:col-span-2">
            <ErrorNotice>{error}</ErrorNotice>
            <SuccessNotice>{saved ? "Profile saved." : ""}</SuccessNotice>
            <Button type="submit" disabled={busy} className="w-fit">
              {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Save profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function PoliciesCard() {
  const { shop, shopId, reload } = useStudioShop();
  const [minNoticeMinutes, setNotice] = useState(shop.minNoticeMinutes);
  const [onlineBookings, setOnline] = useState(shop.onlineBookings);
  const { busy, saved, error, save } = useSave();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking policies</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={(e) => save(e, () => api.workspace(shopId).updatePolicies({ minNoticeMinutes, onlineBookings }), reload)}>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <span className="block font-medium">Online bookings</span>
              <span className="text-muted-foreground">Off: customers see your shop but can&apos;t book online.</span>
            </span>
            <Switch checked={onlineBookings} onCheckedChange={setOnline} />
          </label>
          <Field id="pl-notice" label="Minimum notice">
            <select id="pl-notice" className={nativeSelectClass} value={minNoticeMinutes} onChange={(e) => setNotice(Number(e.target.value))}>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={120}>2 hours</option>
            </select>
          </Field>
          <ErrorNotice>{error}</ErrorNotice>
          <SuccessNotice>{saved ? "Policies saved." : ""}</SuccessNotice>
          <Button type="submit" disabled={busy} className="w-fit">
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Save policies
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PayoutCard() {
  const { shop } = useStudioShop();
  const rows: [string, string][] = [
    ["Legal form", LEGAL_FORMS.find(([k]) => k === shop.legalForm)?.[1] ?? shop.legalForm],
    ["Tax number", shop.taxNumber],
    ["VAT ID", shop.vatId],
    ["IBAN", shop.iban],
    ["Account holder", shop.accountHolder],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payouts and taxes</CardTitle>
        <CardDescription>From your application. Contact Morrow to change them.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="break-words">{v || "—"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
