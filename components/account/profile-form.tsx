"use client";

import { useId, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ApiError, api, type City, type User } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignInPrompt } from "@/components/bookings/api-error-state";
import { cn } from "@/lib/utils";

type Fields = { name: string; mobile: string; homeCityId: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;

const MOBILE_RE = /^(\+49|0049|0)[\d\s/-]{6,16}$/;

function fromUser(user: User): Fields {
  return { name: user.name ?? "", mobile: user.mobile ?? "", homeCityId: user.homeCityId ?? "" };
}

function validate(v: Fields): FieldErrors {
  const errors: FieldErrors = {};
  if (!v.name.trim()) errors.name = "Enter your name so shops know who to expect.";
  else if (v.name.trim().length > 100) errors.name = "Keep your name to 100 characters or fewer.";
  if (v.mobile.trim() && !MOBILE_RE.test(v.mobile.trim()))
    errors.mobile = "Use a German number, like +49 170 5550142 or 0170 5550142.";
  if (!v.homeCityId) errors.homeCityId = "Choose the city you usually book in.";
  return errors;
}

/** Map the backend's field messages to friendly copy. */
function serverFieldErrors(fields: Record<string, string>): FieldErrors {
  const errors: FieldErrors = {};
  if (fields.name) {
    errors.name =
      fields.name === "required" ? "Enter your name so shops know who to expect." : "Keep your name to 100 characters or fewer.";
  }
  if (fields.mobile) errors.mobile = "Use a German number, like +49 170 5550142 or 0170 5550142.";
  if (fields.homeCityId) {
    errors.homeCityId =
      fields.homeCityId === "required" ? "Choose the city you usually book in." : "Choose one of the cities Morrow is live in.";
  }
  return errors;
}

/** Name, mobile and home city: what shops see when the customer books. */
export function ProfileForm({
  user,
  email,
  cities,
  citiesError,
  onSaved,
}: {
  user: User;
  email: string | null;
  cities: City[] | null;
  citiesError: boolean;
  onSaved: (user: User) => void;
}) {
  const id = useId();
  const [values, setValues] = useState<Fields>(() => fromUser(user));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const liveCities = (cities ?? []).filter((c) => c.status === "live");
  // Keep the saved city selectable even if it is no longer live.
  const savedCity = (cities ?? []).find((c) => c.id === user.homeCityId && c.status !== "live");
  const cityOptions = savedCity ? [...liveCities, savedCity] : liveCities;

  function set<K extends keyof Fields>(key: K, value: Fields[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(false);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);
    setSignedOut(false);
    const local = validate(values);
    setErrors(local);
    if (Object.keys(local).length) {
      const first = Object.keys(local)[0];
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setIsSaving(true);
    try {
      const updated = await api.me.updateProfile({
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        homeCityId: values.homeCityId,
      });
      setValues(fromUser(updated));
      setSaved(true);
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setSignedOut(true);
      else if (err instanceof ApiError && err.status === 400 && err.fields) setErrors(serverFieldErrors(err.fields));
      else if (err instanceof ApiError && err.status === 0)
        setFormError("We couldn't reach Morrow. Check your connection and try again.");
      else setFormError("We couldn't save your details right now. Please try again in a moment.");
    } finally {
      setIsSaving(false);
    }
  }

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle id={`${id}-title`} className="font-heading text-lg">
          Profile
        </CardTitle>
        <CardDescription>This is what shops see when you book.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} aria-labelledby={`${id}-title`} className="space-y-5">
          <div aria-live="polite">
            {saved ? (
              <div role="status" className="flex items-start gap-2 rounded-2xl border bg-card px-4 py-3 text-sm">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <strong className="font-medium">Saved.</strong> Your details are up to date.
                </span>
              </div>
            ) : null}
          </div>
          {signedOut ? <SignInPrompt callbackURL="/account" /> : null}
          {formError ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          {errorCount ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>
                {errorCount} {errorCount === 1 ? "thing needs" : "things need"} fixing.
              </AlertTitle>
              <AlertDescription>Check the highlighted fields.</AlertDescription>
            </Alert>
          ) : null}

          <Field id={`${id}-name`} label="Full name" error={errors.name}>
            <Input
              id={`${id}-name`}
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              aria-invalid={!!errors.name || undefined}
              aria-describedby={errors.name ? `${id}-name-error` : undefined}
              maxLength={120}
              required
            />
          </Field>

          <Field id={`${id}-email`} label="E-mail address" hint="Your sign-in e-mail. Change it in Security settings.">
            <Input
              id={`${id}-email`}
              type="email"
              value={email ?? ""}
              readOnly
              aria-describedby={`${id}-email-hint`}
              className="text-muted-foreground"
            />
          </Field>

          <Field
            id={`${id}-mobile`}
            label="Mobile number"
            optional
            hint="Shops use it only if they need to reach you about a booking."
            error={errors.mobile}
          >
            <Input
              id={`${id}-mobile`}
              name="mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+49 170 5550142"
              value={values.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              aria-invalid={!!errors.mobile || undefined}
              aria-describedby={errors.mobile ? `${id}-mobile-error` : `${id}-mobile-hint`}
            />
          </Field>

          <Field
            id={`${id}-homeCityId`}
            label="Your city"
            hint={citiesError ? undefined : "We show shops in this city first."}
            error={errors.homeCityId ?? (citiesError ? "We couldn't load the list of cities. Reload the page to try again." : undefined)}
          >
            <select
              id={`${id}-homeCityId`}
              name="homeCityId"
              autoComplete="address-level2"
              value={values.homeCityId}
              onChange={(e) => set("homeCityId", e.target.value)}
              disabled={!cities}
              aria-invalid={!!errors.homeCityId || undefined}
              aria-describedby={errors.homeCityId || citiesError ? `${id}-homeCityId-error` : `${id}-homeCityId-hint`}
              className={cn(
                "h-8 w-full min-w-0 rounded-2xl border border-transparent bg-input/50 px-2.5 py-1 text-base outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm"
              )}
            >
              <option value="" disabled>
                {cities ? "Choose a city" : citiesError ? "Cities unavailable" : "Loading cities…"}
              </option>
              {cityOptions.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </Field>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSaving} aria-busy={isSaving}>
              {isSaving ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => {
                setValues(fromUser(user));
                setErrors({});
                setFormError(null);
                setSaved(false);
              }}
            >
              Discard
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
