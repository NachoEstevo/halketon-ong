import type { InputHTMLAttributes } from "react";

import { Button } from "@/components/ui/button";
import type { ActivityReport } from "@/lib/domain/types";

export function ReportValidationPanel({
  report,
  action
}: {
  report: ActivityReport;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={action} className="rounded-3xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Datos extraidos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Corregir antes de aprobar metricas finales.
          </p>
        </div>
        <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium">
          {Math.round(report.confidence * 100)}%
        </span>
      </div>

      <input type="hidden" name="reportId" value={report.id} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input name="date" label="Fecha" defaultValue={report.date ?? ""} />
        <Input
          name="location"
          label="Sede"
          defaultValue={report.location ?? ""}
        />
        <Input
          name="program"
          label="Programa"
          defaultValue={report.program ?? ""}
        />
        <Input
          name="activity_type"
          label="Actividad"
          defaultValue={report.activity_type ?? ""}
        />
        <Input
          name="people_reached"
          label="Personas"
          type="number"
          defaultValue={report.people_reached ?? ""}
        />
        <Input
          name="families_reached"
          label="Familias"
          type="number"
          defaultValue={report.families_reached ?? ""}
        />
        <Input
          name="volunteers_count"
          label="Voluntarios"
          type="number"
          defaultValue={report.volunteers_count ?? ""}
        />
      </div>

      <label className="mt-4 grid gap-2 text-sm font-medium">
        Notas
        <textarea
          name="notes"
          defaultValue={report.notes ?? ""}
          rows={5}
          className="rounded-2xl border border-border bg-background/75 p-3 leading-6 outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </label>

      <div className="mt-5 grid gap-3 rounded-2xl border border-border bg-background/65 p-4 text-sm text-muted-foreground">
        <InlineList
          label="Entregado"
          items={report.items_delivered.map((item) =>
            item.quantity ? `${item.quantity} ${item.item}` : item.item
          )}
        />
        <InlineList
          label="Faltantes"
          items={report.missing_items.map((item) =>
            item.quantity ? `${item.quantity} ${item.item}` : item.item
          )}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">
          Aprobar mueve este parte a metricas validadas y conserva trazabilidad a
          la fuente.
        </p>
        <Button type="submit" size="lg">
          Aprobar parte
        </Button>
      </div>
    </form>
  );
}

function Input({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <input
        {...props}
        className="min-h-11 rounded-2xl border border-border bg-background/75 px-3 outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
      />
    </label>
  );
}

function InlineList({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-foreground">
        {items.length > 0 ? items.join(", ") : "-"}
      </p>
    </div>
  );
}
