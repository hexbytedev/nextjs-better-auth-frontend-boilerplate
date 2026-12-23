"use client";

import { api, useApi } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { AuditTable } from "./audit-table";
import { LoadingRows, PageError, PageHead } from "./shared";

export function AuditPage() {
  const { data, error, isLoading: loading } = useApi(
    ["platform", "audit-page"],
    () => Promise.all([api.platform.audit(), api.platform.shops({})])
  );

  return (
    <div className="space-y-5">
      <PageHead
        title="Audit log"
        sub="Every time someone on the platform team downloads an application document or reveals a full IBAN, newest first."
      />
      {error ? (
        <PageError error={error} />
      ) : loading && !data ? (
        <LoadingRows rows={6} label="Loading the audit log" />
      ) : (
        <Card>
          <CardContent>
            <AuditTable
              events={data?.[0] ?? []}
              shopNames={new Map((data?.[1] ?? []).map((s) => [s.id, s.name]))}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
