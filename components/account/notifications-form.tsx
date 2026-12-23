"use client";

import { useId, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ApiError, api, type Notifications, type User } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { SignInPrompt } from "@/components/bookings/api-error-state";

const ROWS: { key: keyof Notifications; title: string; description: string }[] = [
  { key: "reminders", title: "Appointment reminders", description: "E-mail 24 hours before each visit." },
  { key: "receipts", title: "Receipts for online payments", description: "E-mail with the VAT shown." },
  { key: "news", title: "Offers and news from Morrow", description: "Occasional e-mail. Off unless you opt in." },
];

/** E-mail switches. Booking confirmations are always sent. */
export function NotificationsForm({ user, onSaved }: { user: User; onSaved: (user: User) => void }) {
  const id = useId();
  const [values, setValues] = useState<Notifications>(() => ({ ...user.notifications }));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setError(null);
    setSignedOut(false);
    setIsSaving(true);
    try {
      const updated = await api.me.updateNotifications(values);
      setValues({ ...updated.notifications });
      setSaved(true);
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setSignedOut(true);
      else if (err instanceof ApiError && err.status === 0)
        setError("We couldn't reach Morrow. Check your connection and try again.");
      else setError("We couldn't save your preferences right now. Please try again in a moment.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id={`${id}-title`} className="font-heading text-lg">
          Notifications
        </CardTitle>
        <CardDescription>Choose what we send you. Booking confirmations can&apos;t be turned off.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} aria-labelledby={`${id}-title`} className="space-y-5">
          <ul className="divide-y">
            <ToggleRow
              id={`${id}-confirm`}
              title="Booking confirmations and changes"
              description="E-mail. Needed so you don't miss an appointment."
              checked
              disabled
            />
            {ROWS.map((row) => (
              <ToggleRow
                key={row.key}
                id={`${id}-${row.key}`}
                title={row.title}
                description={row.description}
                checked={values[row.key]}
                disabled={isSaving}
                onCheckedChange={(checked) => {
                  setValues((v) => ({ ...v, [row.key]: checked }));
                  setSaved(false);
                }}
              />
            ))}
          </ul>

          <div aria-live="polite">
            {saved ? (
              <div role="status" className="flex items-start gap-2 rounded-2xl border bg-card px-4 py-3 text-sm">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <strong className="font-medium">Preferences saved.</strong>
                </span>
              </div>
            ) : null}
          </div>
          {signedOut ? <SignInPrompt callbackURL="/account" /> : null}
          {error ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" disabled={isSaving} aria-busy={isSaving}>
            {isSaving ? "Saving…" : "Save preferences"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <li className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <label id={`${id}-label`} htmlFor={id} className="block text-sm font-medium">
          {title}
        </label>
        <p id={`${id}-desc`} className="text-xs text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => onCheckedChange?.(next)}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-desc`}
      />
    </li>
  );
}
