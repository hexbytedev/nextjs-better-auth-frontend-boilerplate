"use client";

import Link from "next/link";
import { ArrowRight, CircleCheck, Circle, CircleAlert } from "lucide-react";
import { api, formatDate, useApi, type DocumentKind, type ShopView, qk } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudioShop } from "@/components/studio/shop-context";
import { DocumentUploads } from "@/components/studio/document-upload";
import { DAY_LABELS, LEGAL_FORMS, STATUS_LABEL, WORKSPACE_OPEN } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";
import { cn } from "@/lib/utils";

export default function StudioOverviewPage() {
  const { shop, reload } = useStudioShop();
  const open = WORKSPACE_OPEN.includes(shop.status);
  const reviewing = shop.status === "pending" || shop.status === "action_needed";
  const flagged = shop.documents.filter((d) => d.needsUpdate).map((d) => d.kind as DocumentKind);
  const missing = shop.documents.filter((d) => !d.uploaded && !d.deletedAt).map((d) => d.kind as DocumentKind);
  const onUploaded = () => reload();

  return (
    <>
      <PageHead
        eyebrow="Shop workspace · Overview"
        title={shop.name}
        sub={`${shop.street}, ${shop.postcode} · ${shop.district}`}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid content-start gap-6">
          {reviewing ? <Timeline shop={shop} /> : null}

          {reviewing && (flagged.length || missing.length) ? (
            <Card>
              <CardHeader>
                <CardTitle>{flagged.length ? "Documents need an update" : "Upload your documents"}</CardTitle>
                <CardDescription>
                  We check these once, by hand, and never share them with customers.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DocumentUploads
                  documents={shop.documents}
                  only={[...new Set([...flagged, ...missing])]}
                  onUploaded={onUploaded}
                />
              </CardContent>
            </Card>
          ) : null}

          {open ? <GoLiveChecklist shop={shop} /> : null}

          <VerificationChecks shop={shop} />
        </div>

        <ShopDetails shop={shop} />
      </div>
    </>
  );
}

function Step({ state, title, text }: { state: "done" | "current" | "blocked" | "todo"; title: string; text?: string }) {
  const Icon = state === "done" ? CircleCheck : state === "blocked" ? CircleAlert : Circle;
  return (
    <li className="flex gap-3" aria-current={state === "current" || state === "blocked" ? "step" : undefined}>
      <Icon
        className={cn(
          "mt-0.5 size-5 shrink-0",
          state === "done" && "text-primary",
          state === "blocked" && "text-destructive",
          state === "current" && "text-foreground",
          state === "todo" && "text-muted-foreground"
        )}
        aria-hidden="true"
      />
      <div className="grid gap-0.5 text-sm">
        <strong className={cn("font-medium", state === "todo" && "text-muted-foreground")}>{title}</strong>
        {text ? <p className="text-muted-foreground">{text}</p> : null}
      </div>
    </li>
  );
}

function Timeline({ shop }: { shop: ShopView }) {
  const blocked = shop.status === "action_needed";
  return (
    <Card>
      <CardHeader>
        <CardTitle>{blocked ? "We need one more thing from you" : "Your application is in review"}</CardTitle>
        <CardDescription>
          {blocked
            ? "Your application is paused until you've sent the document below. Nothing else is missing."
            : "Thanks for applying. You can close this page; we'll be in touch as soon as there's news."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-4" aria-label="Application progress">
          <Step state="done" title="Application submitted" text={`${formatDate(shop.createdAt)}.`} />
          <Step
            state={blocked ? "blocked" : "current"}
            title={blocked ? "Documents need an update" : "Documents being checked"}
            text={blocked ? "Upload the documents marked below." : "By hand, usually within 1–2 working days."}
          />
          <Step state="todo" title="Verification call" text="About 10 minutes. We'll call the number you gave us." />
          <Step state="todo" title="Your shop goes live" text="After the call you can add services and take bookings." />
        </ol>
      </CardContent>
    </Card>
  );
}

function GoLiveChecklist({ shop }: { shop: ShopView }) {
  const { data: offers, isLoading } = useApi(qk.offers(shop.id), () => api.workspace(shop.id).offers());
  const activeOffers = offers?.filter((o) => o.active).length ?? 0;
  const { data: staff } = useApi(qk.staff(shop.id), () => api.workspace(shop.id).staff());
  const items: { done: boolean; title: string; text: string; href?: string }[] = [
    { done: true, title: "Account approved", text: "Documents and verification checked" },
    {
      done: activeOffers > 0,
      title: "Add your services",
      text: isLoading
        ? "Checking your menu…"
        : activeOffers
          ? `${activeOffers} service${activeOffers === 1 ? "" : "s"} on your menu`
          : "Customers can't book until you list at least one",
      href: "/studio/services",
    },
    { done: Boolean(staff?.some((s) => s.active && s.hours.length)), title: "Set opening hours", text: "Each specialist's weekly hours make your open slots", href: "/studio/availability" },
    { done: Boolean(staff?.some((s) => s.hasLogin)), title: "Invite your team (optional)", text: "Give your specialists their own login", href: "/studio/team" },
    { done: shop.status === "live", title: "Go live", text: "Your shop appears in search once we switch it live" },
  ];
  const done = items.filter((i) => i.done).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{shop.status === "live" ? "Your shop is live" : "Go-live checklist"}</CardTitle>
        <CardDescription>
          {done} of {items.length} done
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Go-live progress"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={done}
        >
          <div className="h-full bg-primary" style={{ width: `${(done / items.length) * 100}%` }} />
        </div>
        <ul className="grid gap-3">
          {items.map((item) => (
            <li key={item.title} className="flex items-center gap-3">
              {item.done ? (
                <CircleCheck className="size-5 shrink-0 text-primary" aria-label="Done" />
              ) : (
                <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="To do" />
              )}
              <span className="grid min-w-0 flex-1 text-sm">
                <strong className="font-medium">{item.title}</strong>
                <small className="text-muted-foreground">{item.text}</small>
              </span>
              {item.href ? (
                <Link href={item.href} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Open
                  <ArrowRight aria-hidden="true" />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function VerificationChecks({ shop }: { shop: ShopView }) {
  const checks: [boolean, string, string][] = [
    [shop.checks.registration, "Registration", "Gewerbeanmeldung and ID checked"],
    [shop.checks.iban, "Payout account", "Confirmed with a 1-cent test transfer"],
    [shop.checks.vat, "VAT", "USt-IdNr. or § 19 UStG declaration checked"],
    [shop.checks.menu, "Menu", "Reviewed on the verification call"],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Verification</CardTitle>
        <CardDescription>What the Morrow team has checked so far.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {checks.map(([ok, title, text]) => (
            <li key={title} className="flex items-start gap-2 text-sm">
              {ok ? (
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Checked" />
              ) : (
                <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Not checked yet" />
              )}
              <span className="grid">
                <strong className="font-medium">{title}</strong>
                <small className="text-muted-foreground">{text}</small>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ShopDetails({ shop }: { shop: ShopView }) {
  const legal = LEGAL_FORMS.find(([k]) => k === shop.legalForm)?.[1] ?? shop.legalForm;
  const days = DAY_LABELS.filter(([k]) => shop.days.includes(k)).map(([, l]) => l).join(", ");
  const rows: [string, React.ReactNode][] = [
    ["Status", STATUS_LABEL[shop.status] ?? shop.status],
    ["Reference", <code key="ref" className="font-mono">{shop.reference}</code>],
    ["Applied", formatDate(shop.createdAt)],
    ["Categories", shop.categories.join(", ")],
    ["Legal form", legal],
    ["Address", `${shop.street}, ${shop.postcode}`],
    ["District", shop.district],
    ["Hours applied with", days ? `${days} · ${shop.opens}–${shop.closes}` : "—"],
    ["Payout IBAN", <code key="iban" className="font-mono">{shop.iban}</code>],
    ["Owner", `${shop.owner.name} · ${shop.owner.mobile}`],
  ];
  return (
    <Card className="content-start self-start">
      <CardHeader>
        <CardTitle>Shop details</CardTitle>
        {WORKSPACE_OPEN.includes(shop.status) ? (
          <CardDescription>
            <Link href="/studio/settings" className="underline underline-offset-4">
              Edit in settings
            </Link>
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="break-words">{v || "—"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
