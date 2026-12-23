"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { api, ApiError, qk, useApi, type ShopApplication, type ShopView } from "@/lib/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DocumentUploads } from "@/components/studio/document-upload";
import {
  Chip,
  DAY_LABELS,
  ErrorNotice,
  Field,
  LEGAL_FORMS,
  describedBy,
  fieldErrorsOf,
  nativeSelectClass,
  studioErrorMessage,
} from "@/components/studio/form-bits";
import { CATEGORIES } from "@/components/studio/calendar/utils";

const STEPS = ["About you", "Your business", "Location and hours", "Payouts and terms"];

const STEP_FIELDS: (keyof ShopApplication)[][] = [
  ["ownerName", "ownerMobile"],
  ["name", "categories", "website", "legalForm", "vatId", "taxNumber"],
  ["street", "postcode", "cityId", "district", "days", "opens", "closes"],
  ["iban", "accountHolder", "sepaAccepted", "termsAccepted", "authorityConfirmed"],
];

const EMPTY: ShopApplication = {
  ownerName: "",
  ownerMobile: "",
  name: "",
  categories: [],
  website: "",
  legalForm: "einzel",
  vatId: "",
  taxNumber: "",
  street: "",
  postcode: "",
  cityId: "",
  district: "",
  days: ["mon", "tue", "wed", "thu", "fri", "sat"],
  opens: "10:00",
  closes: "19:00",
  iban: "",
  accountHolder: "",
  sepaAccepted: false,
  termsAccepted: false,
  authorityConfirmed: false,
};

const CONSENTS: ["sepaAccepted" | "termsAccepted" | "authorityConfirmed", string][] = [
  ["sepaAccepted", "I allow Morrow to collect commission by SEPA direct debit."],
  ["termsAccepted", "I accept the partner terms."],
  ["authorityConfirmed", "I may act for this business."],
];

/** Apply for a shop: four steps, then the two documents. */
export function ApplyFlow() {
  const me = useApi(qk.me(), api.me.get);
  const cities = useApi(qk.cities(), api.catalog.cities);
  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shop, setShop] = useState<ShopView | null>(null);

  const set = <K extends keyof ShopApplication>(key: K, value: ShopApplication[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const toggle = (key: "categories" | "days", value: string) =>
    set(key, form[key].includes(value) ? form[key].filter((v) => v !== value) : [...form[key], value]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (step === 1 && !form.categories.length) return setError("Pick at least one category.");
    if (step === 2 && !form.days.length) return setError("Pick at least one opening day.");
    if (step < STEPS.length - 1) return setStep(step + 1);

    setBusy(true);
    setErrors({});
    try {
      setShop(await api.me.applyShop(form));
    } catch (err) {
      const fields = fieldErrorsOf(err);
      setErrors(fields);
      const first = STEP_FIELDS.findIndex((list) => list.some((k) => fields[k]));
      if (first >= 0) setStep(first);
      // 403 and 409 explain themselves: not a customer, or an open application.
      setError(err instanceof ApiError && err.status === 403 ? err.message : studioErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const text = (
    key: "ownerName" | "ownerMobile" | "name" | "website" | "vatId" | "taxNumber" | "street" | "postcode" | "district" | "iban" | "accountHolder" | "opens" | "closes",
    label: string,
    props: React.ComponentProps<typeof Input> & { hint?: string; optional?: boolean } = {}
  ) => {
    const { hint, optional, ...input } = props;
    return (
      <Field id={`ap-${key}`} label={label} hint={hint} optional={optional} error={errors[key]}>
        <Input
          {...input}
          {...describedBy(`ap-${key}`, errors[key], Boolean(hint))}
          required={!optional}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      </Field>
    );
  };

  if (shop) {
    const complete = shop.documents.every((d) => d.uploaded);
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{complete ? "Application sent" : "Upload your documents"}</CardTitle>
          <CardDescription>
            Reference <code className="font-mono">{shop.reference}</code>. We check every shop by hand, usually within 1–2 working days.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <DocumentUploads documents={shop.documents} onUploaded={setShop} />
          <Link href="/studio" className={buttonVariants({ variant: complete ? "default" : "outline", className: "w-fit" })}>
            {complete ? "View my application" : "I'll upload later"}
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (me.data && me.data.role !== "customer") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">This account can&apos;t apply</CardTitle>
          <CardDescription>Only a customer account can apply for a shop. An account has one role.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard" className={buttonVariants()}>Go to my home</Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      <header>
        <p className="text-xs font-medium text-muted-foreground">Step {step + 1} of {STEPS.length}</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{STEPS[step]}</h1>
      </header>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Application progress" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
        <div className="h-full bg-primary" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>
      <Card>
        <CardContent>
          <form key={step} onSubmit={submit} className="grid gap-4">
            {step === 0 ? (
              <>
                {text("ownerName", "Your name", { autoComplete: "name", minLength: 2, maxLength: 100 })}
                {text("ownerMobile", "Mobile", { type: "tel", autoComplete: "tel", hint: "A German number, for the verification call." })}
              </>
            ) : step === 1 ? (
              <>
                {text("name", "Shop name", { minLength: 2, maxLength: 60 })}
                <fieldset className="grid gap-2">
                  <legend className="mb-1.5 text-sm font-medium">What you offer</legend>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                      <Chip key={c} pressed={form.categories.includes(c)} onClick={() => toggle("categories", c)}>{c}</Chip>
                    ))}
                  </div>
                  {errors.categories ? <p className="text-xs text-destructive">{errors.categories}</p> : null}
                </fieldset>
                {text("website", "Website", { optional: true, maxLength: 200 })}
                <Field id="ap-legalForm" label="Legal form" error={errors.legalForm}>
                  <select id="ap-legalForm" className={nativeSelectClass} value={form.legalForm} onChange={(e) => set("legalForm", e.target.value)}>
                    {LEGAL_FORMS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </Field>
                {text("taxNumber", "Tax number (Steuernummer)", { hint: "10 to 13 digits." })}
                {text("vatId", "VAT ID", { optional: true, hint: "DE and 9 digits." })}
              </>
            ) : step === 2 ? (
              <>
                {text("street", "Street and number", { autoComplete: "street-address", maxLength: 200 })}
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("postcode", "Postcode", { inputMode: "numeric", pattern: "\\d{5}", maxLength: 5 })}
                  <Field id="ap-cityId" label="City" error={errors.cityId}>
                    <select id="ap-cityId" required className={nativeSelectClass} value={form.cityId} onChange={(e) => set("cityId", e.target.value)}>
                      <option value="">Choose…</option>
                      {(cities.data ?? []).filter((c) => c.status === "live").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </Field>
                </div>
                {text("district", "District", { minLength: 2, maxLength: 100 })}
                <fieldset className="grid gap-2">
                  <legend className="mb-1.5 text-sm font-medium">Open on</legend>
                  <div className="flex flex-wrap gap-2">
                    {DAY_LABELS.map(([k, label]) => (
                      <Chip key={k} pressed={form.days.includes(k)} onClick={() => toggle("days", k)}>{label}</Chip>
                    ))}
                  </div>
                  {errors.days ? <p className="text-xs text-destructive">{errors.days}</p> : null}
                </fieldset>
                <div className="grid grid-cols-2 gap-4">
                  {text("opens", "Opens", { type: "time" })}
                  {text("closes", "Closes", { type: "time" })}
                </div>
              </>
            ) : (
              <>
                {text("iban", "IBAN", { hint: "A German IBAN." })}
                {text("accountHolder", "Account holder", { minLength: 2, maxLength: 100 })}
                {CONSENTS.map(([key, label]) => (
                  <div key={key} className="grid gap-1">
                    <label className="flex items-start gap-2 text-sm">
                      <input type="checkbox" required className="mt-0.5 size-4 accent-[var(--primary)]" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
                      {label}
                    </label>
                    {errors[key] ? <p className="text-xs text-destructive">{errors[key]}</p> : null}
                  </div>
                ))}
              </>
            )}
            <ErrorNotice>{error}</ErrorNotice>
            <div className="flex justify-between gap-2">
              <Button type="button" variant="outline" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>Back</Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                {step === STEPS.length - 1 ? "Send application" : "Continue"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
