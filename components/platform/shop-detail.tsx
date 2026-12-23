"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  PauseCircle,
  PlayCircle,
  Rocket,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  api,
  formatDate,
  formatTime,
  useApi,
  type Checks,
  type DocumentView,
  type ShopMove,
  type ShopView,
  qk,
} from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AuditTable } from "./audit-table";
import { ConfirmDialog } from "./confirm-dialog";
import {
  DOCUMENT_LABEL,
  ErrorAlert,
  LoadingRows,
  PageError,
  StatusPill,
  textareaClass,
} from "./shared";

const LEGAL_FORM: Record<string, string> = {
  einzel: "Sole proprietorship (Einzelunternehmen)",
  gbr: "Partnership (GbR)",
  ug: "UG (haftungsbeschränkt)",
  gmbh: "GmbH",
};

const DAY_LABEL: Record<string, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const CHECKS: { key: keyof Checks; label: string; help: string }[] = [
  {
    key: "registration",
    label: "Business registration (Gewerbeanmeldung)",
    help: "Copy of the trade licence from the local Gewerbeamt matches the application.",
  },
  {
    key: "iban",
    label: "IBAN for payouts",
    help: "Business account in the shop's name, verified with a 1-cent test transfer.",
  },
  {
    key: "vat",
    label: "VAT ID or small-business status",
    help: "USt-IdNr., or a declaration under § 19 UStG (Kleinunternehmer).",
  },
  {
    key: "menu",
    label: "Menu added",
    help: "Services mapped to the Morrow catalog, prices incl. VAT. Needed to go live.",
  },
];

/** The checklist can be changed while the application is open or approved. */
const CHECKS_EDITABLE = ["pending", "action_needed", "approved"];
/** Documents are requested from (and rejection closes) open applications. */
const OPEN = ["pending", "action_needed"];

const KINDS = ["registration", "id"] as const;

const EXTENSIONS: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  );
}

function dateTime(value: string | null | undefined): string {
  return value ? `${formatDate(value)}, ${formatTime(value)}` : "—";
}

export function ShopDetail({ shopId }: { shopId: number }) {
  // The platform API has no single-shop read: find it in the list.
  const loaded = useApi(
    ["platform", "shop-detail"],
    () => Promise.all([api.platform.shops({}), api.catalog.cities()])
  );
  const audit = useApi(qk.platformAudit(shopId), () => api.platform.audit(shopId));
  const [override, setOverride] = useState<ShopView | null>(null);

  if (loaded.error) return <PageError error={loaded.error} />;
  if (loaded.isLoading && !loaded.data) return <LoadingRows rows={8} label="Loading the shop" />;

  const [shops, cities] = loaded.data ?? [[], []];
  const fetched = shops.find((s) => s.id === shopId) ?? null;
  const shop = override && override.id === shopId ? override : fetched;

  if (!shop) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Alert role="alert">
          <AlertTitle>Shop not found</AlertTitle>
          <AlertDescription>
            There is no shop with the id {shopId}. It may have been removed.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const cityName = cities.find((c) => c.id === shop.cityId)?.name ?? shop.cityId;

  function onChange(next: ShopView) {
    setOverride(next);
  }

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            {shop.reference} · applied {formatDate(shop.createdAt)}
          </p>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">{shop.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>
              {shop.district}, {cityName}
            </span>
            <StatusPill status={shop.status} />
          </p>
        </div>
      </div>

      {shop.status === "rejected" ? (
        <Alert>
          <XCircle aria-hidden="true" />
          <AlertTitle>Application rejected{shop.decidedAt ? ` on ${formatDate(shop.decidedAt)}` : ""}</AlertTitle>
          <AlertDescription>
            {shop.rejectionReason
              ? `Reason shown to the applicant: ${shop.rejectionReason}`
              : "No reason was given."}
          </AlertDescription>
        </Alert>
      ) : null}
      {shop.status === "action_needed" ? (
        <Alert>
          <FileText aria-hidden="true" />
          <AlertTitle>Waiting for the applicant</AlertTitle>
          <AlertDescription>
            New documents were requested. The application returns to &quot;Waiting for
            approval&quot; once each flagged document is uploaded again.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <ApplicationCard shop={shop} cityName={cityName} onAudited={audit.reload} />
          <DocumentsCard shop={shop} onChange={onChange} onAudited={audit.reload} />
        </div>
        <div className="space-y-6">
          <ActionsCard shop={shop} onChange={onChange} />
          <ChecksCard shop={shop} onChange={onChange} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit log</CardTitle>
          <CardDescription>Document downloads and IBAN views for this shop.</CardDescription>
        </CardHeader>
        <CardContent>
          {audit.error ? (
            <ErrorAlert error={audit.error} title="Could not load the audit log" />
          ) : audit.isLoading && !audit.data ? (
            <LoadingRows rows={2} label="Loading the audit log" />
          ) : (
            <AuditTable
              events={audit.data ?? []}
              showShop={false}
              emptyText="Nobody has downloaded a document or viewed the IBAN yet."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/platform/shops"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All shops
    </Link>
  );
}

/* ---------- Application data, with the IBAN reveal ---------- */

function ApplicationCard({
  shop,
  cityName,
  onAudited,
}: {
  shop: ShopView;
  cityName: string;
  onAudited: () => void;
}) {
  const [fullIban, setFullIban] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function reveal() {
    if (fullIban) {
      setShown(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const iban = await api.platform.iban(shop.id);
      setFullIban(iban);
      setShown(true);
      onAudited();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const days = (shop.days ?? []).map((d) => DAY_LABEL[d] ?? d).join(", ");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Application</CardTitle>
      </CardHeader>
      <CardContent>
        <h2 className="text-xs font-semibold text-muted-foreground">Owner</h2>
        <dl className="mb-4 divide-y">
          <Row label="Name">{shop.owner?.name || "—"}</Row>
          <Row label="Mobile">
            {shop.owner?.mobile ? (
              <a href={`tel:${shop.owner.mobile}`} className="underline-offset-4 hover:underline">
                {shop.owner.mobile}
              </a>
            ) : (
              "—"
            )}
          </Row>
        </dl>

        <h2 className="text-xs font-semibold text-muted-foreground">Business</h2>
        <dl className="mb-4 divide-y">
          <Row label="Legal form">{LEGAL_FORM[shop.legalForm] ?? shop.legalForm}</Row>
          <Row label="VAT ID">
            {shop.vatId || <span className="text-muted-foreground">None (small business, § 19 UStG?)</span>}
          </Row>
          <Row label="Tax number">{shop.taxNumber || "—"}</Row>
          <Row label="Categories">
            <span className="flex flex-wrap gap-1">
              {(shop.categories ?? []).map((c) => (
                <span key={c} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  {c}
                </span>
              ))}
            </span>
          </Row>
          <Row label="Website">
            {shop.website ? (
              <a
                href={/^https?:\/\//i.test(shop.website) ? shop.website : `https://${shop.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                {shop.website.replace(/^https?:\/\//i, "")}
              </a>
            ) : (
              <span className="text-muted-foreground">Not provided (optional)</span>
            )}
          </Row>
        </dl>

        <h2 className="text-xs font-semibold text-muted-foreground">Location and hours</h2>
        <dl className="mb-4 divide-y">
          <Row label="Address">
            {shop.street}, {shop.postcode} {cityName}
          </Row>
          <Row label="District">{shop.district}</Row>
          <Row label="Opening hours">
            {days || "—"} · {shop.opens}–{shop.closes}
          </Row>
        </dl>

        <h2 className="text-xs font-semibold text-muted-foreground">Payouts</h2>
        <dl className="divide-y">
          <Row label="Account holder">{shop.accountHolder || "—"}</Row>
          <Row label="IBAN">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-mono tabular-nums" aria-live="polite">
                {shown && fullIban ? fullIban : shop.iban}
              </span>
              {shown ? (
                <Button type="button" size="xs" variant="ghost" onClick={() => setShown(false)}>
                  <EyeOff aria-hidden="true" />
                  Hide
                </Button>
              ) : (
                <Button type="button" size="xs" variant="outline" onClick={reveal} disabled={busy}>
                  <Eye aria-hidden="true" />
                  {busy ? "Loading…" : "Reveal full IBAN"}
                </Button>
              )}
            </span>
            {!fullIban ? (
              <span className="mt-1 block text-xs text-muted-foreground">
                For the 1-cent test transfer. Each reveal is recorded in the audit log.
              </span>
            ) : null}
            <div className="mt-2">
              <ErrorAlert error={error} />
            </div>
          </Row>
          <Row label="SEPA mandate">{dateTime(shop.sepaAcceptedAt)}</Row>
          <Row label="Partner terms">{dateTime(shop.termsAcceptedAt)}</Row>
        </dl>
      </CardContent>
    </Card>
  );
}

/* ---------- Documents: download and request again ---------- */

function DocumentsCard({
  shop,
  onChange,
  onAudited,
}: {
  shop: ShopView;
  onChange: (shop: ShopView) => void;
  onAudited: () => void;
}) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const [requesting, setRequesting] = useState(false);
  const canRequest = OPEN.includes(shop.status);

  async function download(kind: (typeof KINDS)[number]) {
    setDownloading(kind);
    setDownloadError(null);
    try {
      const blob = await api.platform.downloadDocument(shop.id, kind);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `shop-${shop.id}-${kind}${EXTENSIONS[blob.type] ?? ""}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      onAudited();
    } catch (err) {
      setDownloadError(err);
    } finally {
      setDownloading(null);
    }
  }

  const documents: DocumentView[] = KINDS.map(
    (kind) =>
      shop.documents?.find((d) => d.kind === kind) ?? {
        kind,
        uploaded: false,
        uploadedAt: null,
        needsUpdate: false,
        message: "",
        deletedAt: null,
      }
  );

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Each download is recorded in the audit log.</CardDescription>
        </div>
        {canRequest && !requesting ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setRequesting(true)}>
            Request documents
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          {documents.map((doc) => {
            const kind = doc.kind as (typeof KINDS)[number];
            return (
              <li key={doc.kind} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{DOCUMENT_LABEL[doc.kind] ?? doc.kind}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.deletedAt
                      ? `Deleted ${formatDate(doc.deletedAt)} (30 days after the decision)`
                      : doc.uploaded && doc.uploadedAt
                        ? `Uploaded ${dateTime(doc.uploadedAt)}`
                        : "Not uploaded"}
                  </p>
                  {doc.needsUpdate ? (
                    <p className="mt-1 text-xs text-orange-700 dark:text-orange-400">
                      Requested again: {doc.message}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => download(kind)}
                  disabled={!doc.uploaded || downloading !== null}
                  aria-label={`Download ${DOCUMENT_LABEL[doc.kind] ?? doc.kind}`}
                >
                  <Download aria-hidden="true" />
                  {downloading === doc.kind ? "Downloading…" : "Download"}
                </Button>
              </li>
            );
          })}
        </ul>
        <ErrorAlert error={downloadError} title="Download failed" />
        {canRequest && requesting ? (
          <RequestDocumentsForm
            shop={shop}
            onCancel={() => setRequesting(false)}
            onDone={(next) => {
              setRequesting(false);
              onChange(next);
            }}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}

function RequestDocumentsForm({
  shop,
  onCancel,
  onDone,
}: {
  shop: ShopView;
  onCancel: () => void;
  onDone: (shop: ShopView) => void;
}) {
  const id = useId();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const chosen = KINDS.filter((k) => selected[k]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (chosen.length === 0) errs.documents = "Choose at least one document.";
    for (const kind of chosen) {
      if (!messages[kind]?.trim()) errs[kind] = "Tell the applicant what to fix.";
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setError(null);
    try {
      const body = Object.fromEntries(chosen.map((k) => [k, messages[k].trim()]));
      const next = await api.platform.requestDocuments(shop.id, body);
      onDone(next);
    } catch (err) {
      setError(err);
      const fields = (err as { fields?: Record<string, string> }).fields;
      if (fields) setFieldErrors(fields);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border p-4" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Request documents again</legend>
        <p className="text-xs text-muted-foreground">
          The applicant sees your message next to each document. The application moves to
          &quot;Documents requested&quot; until each one is uploaded again.
        </p>
        {KINDS.map((kind) => {
          const checkId = `${id}-${kind}`;
          const msgId = `${id}-${kind}-msg`;
          const errId = `${id}-${kind}-err`;
          return (
            <div key={kind} className="space-y-2">
              <label htmlFor={checkId} className="flex items-center gap-2 text-sm font-medium">
                <Checkbox
                  id={checkId}
                  checked={Boolean(selected[kind])}
                  onCheckedChange={(v) => setSelected((s) => ({ ...s, [kind]: Boolean(v) }))}
                />
                {DOCUMENT_LABEL[kind]}
              </label>
              {selected[kind] ? (
                <div className="space-y-1 pl-6">
                  <label htmlFor={msgId} className="sr-only">
                    Message about the {DOCUMENT_LABEL[kind]}
                  </label>
                  <textarea
                    id={msgId}
                    className={textareaClass}
                    maxLength={500}
                    placeholder="e.g. The photo is blurry; please upload a sharper scan."
                    value={messages[kind] ?? ""}
                    onChange={(e) => setMessages((m) => ({ ...m, [kind]: e.target.value }))}
                    aria-invalid={Boolean(fieldErrors[kind]) || undefined}
                    aria-describedby={fieldErrors[kind] ? errId : undefined}
                  />
                  {fieldErrors[kind] ? (
                    <p id={errId} role="alert" className="text-xs text-destructive">
                      {fieldErrors[kind]}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
        {fieldErrors.documents ? (
          <p role="alert" className="text-xs text-destructive">
            {fieldErrors.documents}
          </p>
        ) : null}
      </fieldset>
      <ErrorAlert error={error} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Sending…" : "Send request"}
        </Button>
      </div>
    </form>
  );
}

/* ---------- Checklist ---------- */

function ChecksCard({ shop, onChange }: { shop: ShopView; onChange: (shop: ShopView) => void }) {
  const editable = CHECKS_EDITABLE.includes(shop.status);
  const [checks, setChecks] = useState<Checks>(shop.checks);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const id = useId();

  // Follow the server's checklist when the shop changes.
  useEffect(() => {
    setChecks(shop.checks); // eslint-disable-line react-hooks/set-state-in-effect -- sync from server
  }, [shop.checks]);

  async function toggle(key: keyof Checks, value: boolean) {
    const previous = checks;
    const next = { ...checks, [key]: value };
    setChecks(next);
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const view = await api.platform.setChecks(shop.id, next);
      onChange(view);
      setSaved(true);
    } catch (err) {
      setChecks(previous);
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Onboarding checklist</CardTitle>
        <CardDescription>
          {editable
            ? "Tick each item once you have checked it. Approval needs registration, IBAN and VAT; going live needs the menu."
            : `The checklist is closed: the shop is ${shop.status.replace("_", " ")}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-3">
          {CHECKS.map(({ key, label, help }) => {
            const inputId = `${id}-${key}`;
            return (
              <li key={key}>
                <label htmlFor={inputId} className="flex items-start gap-3">
                  <Checkbox
                    id={inputId}
                    className="mt-0.5"
                    checked={checks[key]}
                    disabled={!editable || saving}
                    onCheckedChange={(v) => toggle(key, Boolean(v))}
                    aria-describedby={`${inputId}-help`}
                  />
                  <span>
                    <span className="block text-sm font-medium">{label}</span>
                    <span id={`${inputId}-help`} className="block text-xs text-muted-foreground">
                      {help}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {saving ? "Saving…" : saved ? "Saved." : ""}
        </p>
        <ErrorAlert error={error} title="Could not save the checklist" />
      </CardContent>
    </Card>
  );
}

/* ---------- Status actions ---------- */

type Pending = "suspend" | "reject" | null;

function ActionsCard({ shop, onChange }: { shop: ShopView; onChange: (shop: ShopView) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<Pending>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [reason, setReason] = useState("");
  const hintId = useId();
  const reasonId = useId();

  const c = shop.checks;
  const missingForApproval = [
    !c.registration && "registration",
    !c.iban && "IBAN",
    !c.vat && "VAT",
  ].filter(Boolean) as string[];
  const missingDocs = KINDS.filter(
    (k) => !shop.documents?.some((d) => d.kind === k && d.uploaded)
  ).map((k) => (k === "id" ? "the owner's ID" : "the business registration"));

  const DONE: Record<ShopMove, string> = {
    approve: `${shop.name} is approved. The owner can now build the menu; take the shop live once it's checked.`,
    "go-live": `${shop.name} is live. Customers can book it now.`,
    suspend: `${shop.name} is hidden from customers. Existing bookings stay.`,
    reactivate: `${shop.name} is live again.`,
  };

  async function run(action: ShopMove, inDialog = false) {
    setBusy(action);
    setError(null);
    setDialogError(null);
    setNotice("");
    try {
      const next = await api.platform.move(shop.id, action);
      onChange(next);
      setNotice(DONE[action]);
      setConfirm(null);
    } catch (err) {
      if (inDialog) setDialogError(err);
      else setError(err);
    } finally {
      setBusy(null);
    }
  }

  async function reject() {
    setBusy("reject");
    setDialogError(null);
    setNotice("");
    try {
      const next = await api.platform.reject(shop.id, reason.trim());
      onChange(next);
      setNotice(`${shop.name}'s application is rejected. The applicant sees your reason.`);
      setConfirm(null);
      setReason("");
    } catch (err) {
      setDialogError(err);
    } finally {
      setBusy(null);
    }
  }

  function openDialog(which: Pending) {
    setDialogError(null);
    setConfirm(which);
  }

  let body: React.ReactNode;
  switch (shop.status) {
    case "pending": {
      const blocked = missingForApproval.length > 0 || missingDocs.length > 0;
      body = (
        <>
          <Button
            type="button"
            onClick={() => run("approve")}
            disabled={busy !== null || blocked}
            aria-describedby={blocked ? hintId : undefined}
          >
            <Check aria-hidden="true" />
            {busy === "approve" ? "Approving…" : "Approve application"}
          </Button>
          {blocked ? (
            <p id={hintId} className="text-xs text-muted-foreground">
              {missingForApproval.length > 0
                ? `Tick ${missingForApproval.join(", ")} first. `
                : ""}
              {missingDocs.length > 0 ? `Waiting for ${missingDocs.join(" and ")}.` : ""}
            </p>
          ) : null}
          <Button
            type="button"
            variant="destructive"
            onClick={() => openDialog("reject")}
            disabled={busy !== null}
          >
            <XCircle aria-hidden="true" />
            Reject application
          </Button>
        </>
      );
      break;
    }
    case "action_needed":
      body = (
        <>
          <p className="text-sm text-muted-foreground">
            Approval opens again once the applicant uploads the requested documents.
          </p>
          <Button
            type="button"
            variant="destructive"
            onClick={() => openDialog("reject")}
            disabled={busy !== null}
          >
            <XCircle aria-hidden="true" />
            Reject application
          </Button>
        </>
      );
      break;
    case "approved":
      body = (
        <>
          <Button
            type="button"
            onClick={() => run("go-live")}
            disabled={busy !== null || !c.menu}
            aria-describedby={!c.menu ? hintId : undefined}
          >
            <Rocket aria-hidden="true" />
            {busy === "go-live" ? "Going live…" : "Go live"}
          </Button>
          {!c.menu ? (
            <p id={hintId} className="text-xs text-muted-foreground">
              Tick &quot;Menu added&quot; first, after checking the menu on the verification call.
            </p>
          ) : null}
        </>
      );
      break;
    case "live":
      body = (
        <Button
          type="button"
          variant="destructive"
          onClick={() => openDialog("suspend")}
          disabled={busy !== null}
        >
          <PauseCircle aria-hidden="true" />
          Suspend listing
        </Button>
      );
      break;
    case "suspended":
      body = (
        <Button type="button" onClick={() => run("reactivate")} disabled={busy !== null}>
          {busy === "reactivate" ? <RotateCcw aria-hidden="true" /> : <PlayCircle aria-hidden="true" />}
          {busy === "reactivate" ? "Reactivating…" : "Reactivate"}
        </Button>
      );
      break;
    default:
      body = (
        <p className="text-sm text-muted-foreground">
          No actions: a rejected applicant may apply again with a new application.
        </p>
      );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status</CardTitle>
        <CardDescription>
          <StatusPill status={shop.status} />
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {body}
        <p aria-live="polite" className="text-sm text-primary">
          {notice}
        </p>
        <ErrorAlert error={error} />
      </CardContent>

      <ConfirmDialog
        open={confirm === "suspend"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Suspend ${shop.name}?`}
        description="The shop disappears from the marketplace and customers can't book it. Existing bookings stay. You can reactivate it any time."
        confirmLabel="Suspend listing"
        busy={busy === "suspend"}
        error={dialogError}
        onConfirm={() => run("suspend", true)}
      />

      <ConfirmDialog
        open={confirm === "reject"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Reject ${shop.name}?`}
        description="This closes the application. The applicant sees your reason and may apply again."
        confirmLabel="Reject application"
        busy={busy === "reject"}
        error={dialogError}
        onConfirm={reject}
      >
        <div className="space-y-1.5">
          <label htmlFor={reasonId} className="text-sm font-medium">
            Reason for the applicant
          </label>
          <textarea
            id={reasonId}
            className={textareaClass}
            maxLength={500}
            placeholder="e.g. The business registration doesn't match the shop's address."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Optional, up to 500 characters.</p>
        </div>
      </ConfirmDialog>
    </Card>
  );
}
