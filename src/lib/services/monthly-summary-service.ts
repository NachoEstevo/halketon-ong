import type { DashboardMetrics } from "@/lib/services/metrics-service";

export function buildMonthlySummary(
  metrics: DashboardMetrics & { monthLabel: string }
) {
  return [
    `Durante ${metrics.monthLabel} se validaron ${metrics.activitiesRegistered} actividades basadas en ${metrics.sourceCount} partes fuente.`,
    `En total se alcanzaron ${metrics.peopleReached} personas y ${metrics.familiesReached} familias.`,
    `Se detectaron ${metrics.followUpsOpen} seguimientos pendientes.`,
    `Hay ${metrics.incompleteReports} registros incompletos que requieren revision antes del reporte final.`
  ].join(" ");
}
