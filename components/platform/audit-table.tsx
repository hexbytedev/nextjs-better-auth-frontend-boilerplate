"use client";

import Link from "next/link";
import { Download, KeyRound, ScrollText } from "lucide-react";
import { formatDate, formatTime, type AuditEvent } from "@/lib/api";
import { AUDIT_ACTION_LABEL, DOCUMENT_LABEL } from "./shared";

function describe(event: AuditEvent): string {
  const action = AUDIT_ACTION_LABEL[event.action] ?? event.action;
  if (event.action === "download_document" && event.detail) {
    return `${action}: ${DOCUMENT_LABEL[event.detail] ?? event.detail}`;
  }
  return event.detail ? `${action} (${event.detail})` : action;
}

export function AuditTable({
  events,
  shopNames,
  showShop = true,
  emptyText = "No privileged actions recorded yet.",
}: {
  events: AuditEvent[];
  shopNames?: Map<number, string>;
  showShop?: boolean;
  emptyText?: string;
}) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
        <ScrollText className="size-6" aria-hidden="true" />
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2 pr-4 font-medium">When</th>
            <th scope="col" className="py-2 pr-4 font-medium">Action</th>
            {showShop ? <th scope="col" className="py-2 pr-4 font-medium">Shop</th> : null}
            <th scope="col" className="py-2 font-medium">By</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => {
            const Icon = event.action === "view_iban" ? KeyRound : Download;
            return (
              <tr key={event.id} className="border-b last:border-0">
                <td className="py-2.5 pr-4 whitespace-nowrap tabular-nums">
                  <time dateTime={event.createdAt}>
                    {formatDate(event.createdAt)}, {formatTime(event.createdAt)}
                  </time>
                </td>
                <td className="py-2.5 pr-4">
                  <span className="inline-flex items-center gap-2">
                    <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    {describe(event)}
                  </span>
                </td>
                {showShop ? (
                  <td className="py-2.5 pr-4">
                    <Link
                      href={`/platform/shops/${event.shopId}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {shopNames?.get(event.shopId) ?? `Shop #${event.shopId}`}
                    </Link>
                  </td>
                ) : null}
                <td className="py-2.5 text-muted-foreground">Team member #{event.actorId}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
