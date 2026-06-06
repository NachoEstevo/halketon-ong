import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { computeMetricsFromReports } from "@/lib/services/metrics-service";

export const dynamic = "force-dynamic";

export default async function MetricsPage() {
  const result = await loadMetrics();

  if ("error" in result) {
    return (
      <AppShell>
        <ConfigError error={result.error} />
      </AppShell>
    );
  }

  const { metrics, statusCounts } = result;
  const totalReports = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Impacto validado"
        title="Metricas"
        description="Lectura basada en partes validados y tareas persistidas. Los incompletos quedan fuera del impacto final."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/reports?status=validated">Ver fuentes</Link>
          </Button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="Actividades validadas"
          value={metrics.activitiesRegistered}
          detail={`${metrics.sourceCount} partes fuente`}
        />
        <MetricCard
          label="Personas alcanzadas"
          value={metrics.peopleReached}
          detail="Sumatoria validada"
        />
        <MetricCard
          label="Familias alcanzadas"
          value={metrics.familiesReached}
          detail="Sumatoria validada"
        />
        <MetricCard
          label="Seguimientos abiertos"
          value={metrics.followUpsOpen}
          detail="Tareas operativas"
        />
        <MetricCard
          label="Partes incompletos"
          value={metrics.incompleteReports}
          detail="No entran al impacto"
        />
        <MetricCard
          label="Bandeja total"
          value={totalReports}
          detail="Todos los estados"
        />
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_0.8fr]">
        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Estado de partes</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Distribucion actual de la bandeja.
          </p>
          <div className="mt-5 grid gap-3">
            <StatusBar
              label="Pendientes"
              value={statusCounts.pending_validation}
              total={totalReports}
            />
            <StatusBar
              label="Incompletos"
              value={statusCounts.incomplete}
              total={totalReports}
            />
            <StatusBar
              label="Insuficientes"
              value={statusCounts.insufficient}
              total={totalReports}
            />
            <StatusBar
              label="Validados"
              value={statusCounts.validated}
              total={totalReports}
            />
            <StatusBar
              label="Descartados"
              value={statusCounts.discarded + statusCounts.duplicate}
              total={totalReports}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Criterio de impacto</h2>
          <div className="mt-4 grid gap-4 text-sm leading-6 text-muted-foreground">
            <p>
              Los numeros de impacto salen solo de reportes validados. Los
              seguimientos abiertos se leen desde tareas persistidas.
            </p>
            <p>
              Si hay incompletos, el cierre mensual debe tratarlos como trabajo
              pendiente y no como impacto confirmado.
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

async function loadMetrics() {
  try {
    const env = getAppEnv();
    const reportsRepository = createReportsRepository();
    const operationsRepository = createReportOperationsRepository();
    const [reports, followUpsOpen, statusCounts] = await Promise.all([
      reportsRepository.listActivityReports({
        organizationId: env.DEMO_ORGANIZATION_ID,
        limit: 1000
      }),
      operationsRepository.countOpenFollowUpTasks(env.DEMO_ORGANIZATION_ID),
      reportsRepository.countReportsByStatus(env.DEMO_ORGANIZATION_ID)
    ]);
    const metrics = computeMetricsFromReports(reports, { followUpsOpen });

    return { metrics, statusCounts };
  } catch (error) {
    return { error };
  }
}

function MetricCard({
  label,
  value,
  detail
}: {
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-4 text-4xl font-semibold">{value}</p>
      <p className="mt-2 text-xs font-medium uppercase text-muted-foreground">
        {detail}
      </p>
    </div>
  );
}

function StatusBar({
  label,
  value,
  total
}: {
  label: string;
  value: number;
  total: number;
}) {
  const width = total > 0 ? Math.max(4, Math.round((value / total) * 100)) : 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
