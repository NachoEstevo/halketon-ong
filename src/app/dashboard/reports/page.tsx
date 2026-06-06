import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { ConfigError } from "@/components/ui/config-error";
import { Button } from "@/components/ui/button";
import { ReportQueueTable } from "@/components/reports/report-queue-table";
import { ReportStatusTabs } from "@/components/reports/report-status-tabs";
import type { ReportStatus } from "@/lib/domain/types";
import { getAppEnv } from "@/lib/config/env";
import { createReportsRepository } from "@/lib/persistence/reports-repository";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const activeStatus = reportStatus(status);
  const result = await loadReports(activeStatus);

  if ("error" in result) {
    return (
      <AppShell>
        <ConfigError error={result.error} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Revision"
        title="Bandeja de partes"
        description="Partes recibidos por WhatsApp o ingesta interna. Las metricas finales solo cambian despues de validar."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/api/exports/reports.csv?type=incomplete">
                CSV incompletos
              </Link>
            </Button>
            <Button asChild>
              <Link href="/api/exports/reports.csv?type=validated">
                CSV validados
              </Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-5">
        <ReportStatusTabs
          activeStatus={activeStatus}
          counts={result.statusCounts}
        />
        <ReportQueueTable reports={result.reports} />
      </div>
    </AppShell>
  );
}

async function loadReports(status?: ReportStatus) {
  try {
    const env = getAppEnv();
    const repository = createReportsRepository();
    const [reports, statusCounts] = await Promise.all([
      repository.listActivityReports({
        organizationId: env.DEMO_ORGANIZATION_ID,
        status,
        limit: 100
      }),
      repository.countReportsByStatus(env.DEMO_ORGANIZATION_ID)
    ]);

    return { reports, statusCounts };
  } catch (error) {
    return { error };
  }
}

function reportStatus(value: string | undefined): ReportStatus | undefined {
  const statuses = [
    "pending_validation",
    "incomplete",
    "validated",
    "discarded",
    "duplicate",
    "insufficient"
  ] as const;

  return statuses.find((status) => status === value);
}
