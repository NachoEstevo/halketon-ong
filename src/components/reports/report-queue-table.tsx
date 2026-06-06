import Link from "next/link";

import { StatusPill } from "@/components/ui/status-pill";
import type { ActivityReport } from "@/lib/domain/types";

export function ReportQueueTable({ reports }: { reports: ActivityReport[] }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[940px] border-collapse text-sm">
          <thead className="border-b border-border bg-muted/70 text-left text-xs font-medium uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Parte</th>
              <th className="px-4 py-3">Sede</th>
              <th className="px-4 py-3">Impacto</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Confianza</th>
              <th className="px-4 py-3">Operacion</th>
              <th className="px-4 py-3">Alertas</th>
              <th className="px-4 py-3">Accion</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr
                key={report.id}
                className="border-b border-border/80 transition last:border-0 hover:bg-muted/35"
              >
                <td className="px-4 py-4 align-top">
                  <p className="font-medium">
                    {report.activity_type ?? "Actividad sin clasificar"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {report.date ?? "Sin fecha"}
                  </p>
                </td>
                <td className="px-4 py-4 align-top">
                  {report.location ?? "Sin sede"}
                </td>
                <td className="px-4 py-4 align-top">
                  <p>{report.people_reached ?? "-"} personas</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {report.families_reached ?? "-"} familias
                  </p>
                </td>
                <td className="px-4 py-4 align-top">
                  <StatusPill status={report.status} />
                </td>
                <td className="px-4 py-4 align-top">
                  {Math.round(report.confidence * 100)}%
                </td>
                <td className="px-4 py-4 align-top">
                  <p>{report.missing_required_fields.length} faltantes</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {report.follow_ups.length + report.missing_items.length}{" "}
                    seguimientos
                  </p>
                </td>
                <td className="px-4 py-4 align-top">
                  {report.sensitive_data_detected ? (
                    <span className="text-danger">Sensible</span>
                  ) : (
                    <span className="text-muted-foreground">Sin alertas</span>
                  )}
                </td>
                <td className="px-4 py-4 align-top">
                  <Link
                    className="font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
                    href={`/dashboard/reports/${report.id}`}
                  >
                    Revisar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reports.length === 0 ? (
        <div className="px-5 py-10 text-sm text-muted-foreground">
          No hay partes para este filtro.
        </div>
      ) : null}
    </div>
  );
}
