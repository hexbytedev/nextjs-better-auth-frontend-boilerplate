"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Mail, Pencil, Plus } from "lucide-react";
import { api, formatDate, qk, useApi, type StaffInvite, type StaffView } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, SuccessNotice, studioErrorMessage } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";
import { EmptyState, LoadingBlock } from "@/components/studio/calendar/states";
import { CATEGORIES, hoursSummary } from "@/components/studio/calendar/utils";
import { StaffEditor } from "./staff-editor";

export function TeamView() {
  const { shop, shopId } = useStudioShop();
  const staff = useApi(qk.staff(shopId), () => api.workspace(shopId).staff());
  const offers = useApi(qk.offers(shopId), () => api.workspace(shopId).offers());
  const invites = useApi(qk.invites(shopId), () => api.workspace(shopId).invites());
  const [editing, setEditing] = useState<StaffView | "new" | null>(null);
  const [inviting, setInviting] = useState<StaffView | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [now] = useState(() => Date.now());

  const offersByCategory: Record<string, string[]> = {};
  const catalog = useApi(qk.catalog(), api.catalog.catalog);
  for (const o of offers.data ?? []) {
    const category = catalog.data?.find((s) => s.id === o.catalogServiceId)?.category;
    if (category && o.active) (offersByCategory[category] ??= []).push(o.name);
  }
  const canInvite = shop.status === "approved" || shop.status === "live";

  async function run(id: number, action: () => Promise<unknown>, done: string) {
    setBusyId(id);
    setError(null);
    setNotice("");
    try {
      await action();
      setNotice(done);
    } catch (err) {
      setError(studioErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Shop workspace · Team"
        title="Your specialists"
        sub="Switched-off people are hidden from customers. Booked visits stay."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" /> Add team member
          </Button>
        }
      />
      <ErrorNotice>{error ?? (staff.error ? studioErrorMessage(staff.error) : null)}</ErrorNotice>
      <SuccessNotice>{notice}</SuccessNotice>
      {!staff.data ? (
        staff.error ? null : <LoadingBlock label="Loading your team…" />
      ) : !staff.data.length ? (
        <EmptyState title="No team members yet">Add the people customers can book.</EmptyState>
      ) : (
        <Card>
          <CardContent>
            <ul className="divide-y">
              {staff.data.map((s) => {
                const invite: StaffInvite | undefined = invites.data?.find((i) => i.staffId === s.id);
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="grid size-10 place-items-center rounded-full font-medium text-white" style={{ background: s.color }} aria-hidden="true">
                      {s.name.slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{s.name}</span>
                        {!s.active ? <Badge variant="secondary">Switched off</Badge> : null}
                        {s.hasLogin ? <Badge variant="outline">Has a login</Badge> : null}
                      </span>
                      <span className="block text-xs text-muted-foreground">{s.jobTitle} · {s.skills.join(", ")}</span>
                      <span className="block text-xs text-muted-foreground">{hoursSummary(s.hours)}</span>
                      {invite ? (
                        <span className="block text-xs">
                          Invited {invite.email}, {Date.parse(invite.expiresAt) < now ? "expired" : "expires"} {formatDate(invite.expiresAt)}{" "}
                          <button
                            type="button"
                            className="underline underline-offset-4"
                            disabled={busyId === s.id}
                            onClick={() => run(s.id, () => api.workspace(shopId).revokeInvite(s.id), "Invitation cancelled.")}
                          >
                            Cancel invitation
                          </button>
                        </span>
                      ) : null}
                    </span>
                    {!s.hasLogin && s.active && canInvite ? (
                      <Button size="sm" variant="outline" onClick={() => setInviting(s)}>
                        <Mail aria-hidden="true" /> {invite ? "Send again" : "Invite"}
                      </Button>
                    ) : null}
                    <Switch
                      checked={s.active}
                      disabled={busyId === s.id}
                      onCheckedChange={(active) =>
                        run(s.id, () => api.workspace(shopId).setStaffActive(s.id, active), `${s.name} is ${active ? "active" : "switched off"}.`)
                      }
                      aria-label={`${s.name} can be booked`}
                    />
                    <Button variant="ghost" size="icon" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
                      <Pencil aria-hidden="true" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
      {editing ? (
        <StaffEditor
          shopId={shopId}
          existing={editing === "new" ? null : editing}
          categories={[...CATEGORIES]}
          offersByCategory={offersByCategory}
          onClose={() => setEditing(null)}
          onSaved={(member, created) => {
            setEditing(null);
            setNotice(`${member.name} ${created ? "added" : "saved"}.`);
          }}
        />
      ) : null}
      {inviting ? (
        <InviteDialog
          shopId={shopId}
          member={inviting}
          email={invites.data?.find((i) => i.staffId === inviting.id)?.email ?? ""}
          onClose={() => setInviting(null)}
          onSent={(email) => {
            setInviting(null);
            setNotice(`Invitation sent to ${email}.`);
          }}
        />
      ) : null}
    </>
  );
}

function InviteDialog({
  shopId,
  member,
  email: initial,
  onClose,
  onSent,
}: {
  shopId: number;
  member: StaffView;
  email: string;
  onClose: () => void;
  onSent: (email: string) => void;
}) {
  const [email, setEmail] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.workspace(shopId).invite(member.id, email.trim());
      onSent(email.trim());
    } catch (err) {
      setError(studioErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite {member.name}</DialogTitle>
          <DialogDescription>The link works for 7 days. A new one replaces the old one.</DialogDescription>
        </DialogHeader>
        <form id="invite-form" onSubmit={submit} className="grid gap-1.5">
          <Label htmlFor="invite-email">Their email</Label>
          <Input id="invite-email" type="email" required maxLength={100} spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorNotice>{error}</ErrorNotice>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="invite-form" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Send invitation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
