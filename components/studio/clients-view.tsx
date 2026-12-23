"use client";

import { useState } from "react";
import { api, formatDate, qk, useApi } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useStudioShop } from "@/components/studio/shop-context";
import { ErrorNotice, studioErrorMessage } from "@/components/studio/form-bits";
import { PageHead } from "@/components/studio/page-head";
import { EmptyState, LoadingBlock } from "@/components/studio/calendar/states";
import { useDebounced } from "./use-debounced";

/** People who phoned in or walked in; they need no account. */
export function ClientsView() {
  const { shopId } = useStudioShop();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const { data, error } = useApi(qk.clients(shopId, q), () => api.workspace(shopId).clients(q));

  return (
    <>
      <PageHead
        eyebrow="Shop workspace · Clients"
        title="Clients"
        sub="People you booked yourself. A client is added with their first booking, in the calendar."
      />
      <Input type="search" aria-label="Search clients" placeholder="Name, email or phone" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
      <ErrorNotice>{error ? studioErrorMessage(error) : null}</ErrorNotice>
      {!data ? (
        error ? null : <LoadingBlock label="Loading clients…" />
      ) : !data.length ? (
        <EmptyState title={q ? "Nobody matches" : "No clients yet"} />
      ) : (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Since</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.phone || "—"}</TableCell>
                    <TableCell>{c.email || "—"}</TableCell>
                    <TableCell>{formatDate(c.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
