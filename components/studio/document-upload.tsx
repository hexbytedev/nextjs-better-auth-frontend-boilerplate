"use client";

import { useId, useRef, useState } from "react";
import { CircleAlert, CircleCheck, FileText, Loader2, Upload } from "lucide-react";
import { api, formatDate, type DocumentKind, type DocumentView, type ShopView } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { studioErrorMessage } from "@/components/studio/form-bits";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;
const OK_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export const DOCUMENT_INFO: Record<DocumentKind, { label: string; hint: string }> = {
  registration: {
    label: "Gewerbeanmeldung",
    hint: "Your trade registration, or a Freiberufler confirmation from the Finanzamt.",
  },
  id: {
    label: "ID of the owner",
    hint: "Passport or Personalausweis, front and back in one PDF or photo.",
  },
};

function checkFile(file: File): string | null {
  if (!OK_TYPES.includes(file.type) && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    return "That file type isn't supported. Upload a PDF, JPG or PNG.";
  }
  if (file.size > MAX_BYTES) {
    return `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Files can be at most 5 MB.`;
  }
  return null;
}

/** One upload tile for a document kind: shows its state and uploads a replacement. */
export function DocumentTile({
  kind,
  doc,
  onUploaded,
}: {
  kind: DocumentKind;
  doc?: DocumentView;
  onUploaded: (shop: ShopView) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const info = DOCUMENT_INFO[kind];
  const uploaded = !!doc?.uploaded;
  const needsUpdate = !!doc?.needsUpdate;
  const done = uploaded && !needsUpdate;

  async function upload(file: File) {
    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const shop = await api.me.uploadDocument(kind, file);
      setFileName(file.name);
      onUploaded(shop);
    } catch (err) {
      setError(studioErrorMessage(err, "The upload failed. Please try again."));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div
      className={cn(
        "grid gap-3 rounded-2xl border p-4",
        error || needsUpdate ? "border-destructive/40" : done ? "border-primary/40" : "border-border"
      )}
    >
      <div className="flex items-start gap-3">
        {done ? (
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        ) : needsUpdate ? (
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
        ) : (
          <FileText className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <div className="grid gap-0.5 text-sm">
          <strong className="font-medium">{info.label}</strong>
          <span className="text-muted-foreground">
            {needsUpdate
              ? "Needs an update"
              : done
                ? `${fileName ?? "Uploaded"}${doc?.uploadedAt ? ` · ${formatDate(doc.uploadedAt)}` : ""}`
                : info.hint}
          </span>
          {needsUpdate && doc?.message ? (
            <span className="text-foreground">&ldquo;{doc.message}&rdquo;</span>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="sr-only"
          aria-describedby={`${inputId}-hint${error ? ` ${inputId}-error` : ""}`}
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <Button
          type="button"
          variant={done ? "outline" : "default"}
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          aria-label={`${uploaded ? "Replace" : "Choose"} file for ${info.label}`}
        >
          {busy ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Upload aria-hidden="true" />
          )}
          {busy ? "Uploading…" : uploaded ? "Replace file" : "Choose file"}
        </Button>
      </div>
      <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
        PDF, JPG or PNG · max 5 MB · stored encrypted, deleted if you&apos;re not approved.
      </p>
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function DocumentUploads({
  documents,
  onUploaded,
  only,
}: {
  documents: DocumentView[];
  onUploaded: (shop: ShopView) => void;
  /** Show only these kinds (e.g. the flagged ones). */
  only?: DocumentKind[];
}) {
  const kinds = (only ?? (["registration", "id"] as DocumentKind[]));
  return (
    <div className="grid gap-3">
      {kinds.map((kind) => (
        <DocumentTile
          key={kind}
          kind={kind}
          doc={documents.find((d) => d.kind === kind)}
          onUploaded={onUploaded}
        />
      ))}
    </div>
  );
}
