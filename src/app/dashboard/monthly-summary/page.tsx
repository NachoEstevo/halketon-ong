import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { buildMonthlySummary } from "@/lib/services/monthly-summary-service";

export const dynamic = "force-dynamic";

export default async function MonthlySummaryPage({
  searchParams
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const targetMonth = month ?? currentMonth();
  const result = await loadSummary(targetMonth);

  if ("error" in result) {
    return (
      <AppShell>
        <ConfigError error={result.error} />
      </AppShell>
    );
  }

  const { metrics, summary } = result;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Cierre mensual"
        title={`Resumen de ${monthLabel(targetMonth)}`}
        description="Texto ejecutivo generado desde partes validados, con pendientes separados para evitar inflar el impacto."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/api/exports/reports.csv?type=incomplete">
                Exportar pendientes
              </Link>
            </Button>
            <Button asChild>
              <Link href="/api/exports/reports.csv?type=validated">
                Exportar validados
              </Link>
            </Button>
          </>
        }
      />

      <form className="mb-5 flex flex-wrap items-end gap-3 rounded-3xl border border-border bg-card p-4">
        <label className="grid gap-2 text-sm font-medium">
          Mes de cierre
          <input
            name="month"
            type="month"
            defaultValue={targetMonth}
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <Button type="submit">Generar cierre</Button>
      </form>

      <section className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <article className="rounded-3xl border border-border bg-card p-6">
          <p className="text-lg leading-8 text-foreground">{summary}</p>
          {metrics.incompleteReports > 0 ? (
            <div className="mt-6 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-warning">
              Hay partes incompletos o insuficientes. El cierre puede usarse como
              borrador operativo, pero el reporte final debe resolverlos o
              excluirlos explicitamente.
            </div>
          ) : null}
        </article>

        <aside className="grid gap-3">
          <SummaryMetric
            label="Actividades validadas"
            value={metrics.activitiesRegistered}
          />
          <SummaryMetric
            label="Personas alcanzadas"
            value={metrics.peopleReached}
          />
          <SummaryMetric
            label="Familias alcanzadas"
            value={metrics.familiesReached}
          />
          <SummaryMetric
            label="Seguimientos abiertos"
            value={metrics.followUpsOpen}
          />
          <SummaryMetric
            label="Partes pendientes"
            value={metrics.incompleteReports}
          />
        </aside>
      </section>
    </AppShell>
  );
}

async function loadSummary(targetMonth: string) {
  try {
    const env = getAppEnv();
    const metrics = await createReportsRepository().computeMonthlyMetrics(
      env.DEMO_ORGANIZATION_ID,
      targetMonth
    );
    const followUpsOpen =
      await createReportOperationsRepository().countOpenFollowUpTasks(
        env.DEMO_ORGANIZATION_ID
      );
    const metricsForSummary = {
      ...metrics,
      followUpsOpen,
      sourceCount: metrics.activitiesRegistered,
      monthLabel: monthLabel(targetMonth)
    };
    const summary = buildMonthlySummary(metricsForSummary);

    return { metrics: metricsForSummary, summary };
  } catch (error) {
    return { error };
  }
}

function SummaryMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function monthLabel(month: string) {
  const [year, oneBasedMonth] = month.split("-").map(Number);

  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(year, oneBasedMonth - 1, 1)));
}
