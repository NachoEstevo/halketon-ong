import type { RawMessage } from "@/lib/domain/types";

export function ReportSourcePanel({ rawMessage }: { rawMessage: RawMessage | null }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Fuente</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Mensaje original y trazabilidad de procesamiento.
          </p>
        </div>
        {rawMessage ? (
          <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium">
            {rawMessage.processingStatus}
          </span>
        ) : null}
      </div>

      <dl className="mt-5 grid gap-4 text-sm">
        <Field label="Mensaje original" value={rawMessage?.text} multiline />
        <Field label="Transcripcion" value={rawMessage?.transcription} multiline />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Field label="Proveedor" value={rawMessage?.provider} />
          <Field label="Tipo" value={rawMessage?.messageType} />
          <Field label="Recibido" value={rawMessage?.receivedAt} />
          <Field label="Remitente" value={rawMessage?.senderPhone} />
        </div>
        {rawMessage?.processingError ? (
          <div className="rounded-2xl border border-danger/25 bg-danger/5 p-4">
            <dt className="text-xs font-medium uppercase text-danger">
              Error de procesamiento
            </dt>
            <dd className="mt-2 leading-6 text-muted-foreground">
              {rawMessage.processingError}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

function Field({
  label,
  value,
  multiline = false
}: {
  label: string;
  value?: string | null;
  multiline?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </dt>
      <dd
        className={
          multiline
            ? "mt-2 whitespace-pre-wrap rounded-2xl border border-border bg-background/65 p-3 leading-6"
            : "mt-1 leading-6"
        }
      >
        {value ?? "-"}
      </dd>
    </div>
  );
}
