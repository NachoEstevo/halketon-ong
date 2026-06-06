import Link from "next/link";

import { StatusPill } from "@/components/ui/status-pill";
import type { ActivityReport } from "@/lib/domain/types";

export function ReportsTable({ reports }: { reports: ActivityReport[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3">Sede</th>
            <th className="px-4 py-3">Actividad</th>
            <th className="px-4 py-3">Personas</th>
            <th className="px-4 py-3">Estado</th>
            <th className="px-4 py-3">Confianza</th>
            <th className="px-4 py-3">Alertas</th>
            <th className="px-4 py-3">Accion</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id} className="border-t border-border">
              <td className="px-4 py-3">{report.date ?? "Sin fecha"}</td>
              <td className="px-4 py-3">{report.location ?? "Sin sede"}</td>
              <td className="px-4 py-3">
                {report.activity_type ?? "Sin actividad"}
              </td>
              <td className="px-4 py-3">{report.people_reached ?? "-"}</td>
              <td className="px-4 py-3">
                <StatusPill status={report.status} />
              </td>
              <td className="px-4 py-3">{Math.round(report.confidence * 100)}%</td>
              <td className="px-4 py-3">
                {report.sensitive_data_detected ? "Sensible" : "-"}
              </td>
              <td className="px-4 py-3">
                <Link className="font-medium underline" href={`/dashboard/reports/${report.id}`}>
                  Revisar
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {reports.length === 0 ? (
        <div className="px-4 py-8 text-sm text-muted-foreground">
          No hay partes para mostrar.
        </div>
      ) : null}
    </div>
  );
}
