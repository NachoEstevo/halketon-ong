import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { DashboardSummary } from "@/components/dashboard/dashboard-summary";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { buildDashboardSummary } from "@/lib/services/dashboard-summary";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const result = await loadDashboard();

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
        eyebrow="Operacion"
        title="Resumen operativo"
        description="Partes, faltantes y seguimientos reales de la organizacion."
      />
      <DashboardSummary {...result} />
    </AppShell>
  );
}

async function loadDashboard() {
  try {
    const env = getAppEnv();
    const reportsRepository = createReportsRepository();
    const operationsRepository = createReportOperationsRepository();
    const fieldTasksRepository = createFieldTasksRepository();
    const month = new Date().toISOString().slice(0, 7);

    const [
      reportStatusCounts,
      openTasks,
      pendingQuestions,
      monthlyMetrics,
      reviewReports,
      openTaskRows,
      pendingQuestionRows,
      processingFailures,
      fieldTasks
    ] = await Promise.all([
      reportsRepository.countReportsByStatus(env.DEMO_ORGANIZATION_ID),
      operationsRepository.countOpenFollowUpTasks(env.DEMO_ORGANIZATION_ID),
      operationsRepository.countPendingMissingFieldQuestions(
        env.DEMO_ORGANIZATION_ID
      ),
      reportsRepository.computeMonthlyMetrics(env.DEMO_ORGANIZATION_ID, month),
      reportsRepository.listActivityReports({
        organizationId: env.DEMO_ORGANIZATION_ID,
        limit: 6
      }),
      operationsRepository.listOpenFollowUpTasksForOrganization(
        env.DEMO_ORGANIZATION_ID,
        6
      ),
      operationsRepository.listPendingQuestionsForOrganization(
        env.DEMO_ORGANIZATION_ID,
        6
      ),
      reportsRepository.listRecentProcessingFailures(
        env.DEMO_ORGANIZATION_ID,
        5
      ),
      fieldTasksRepository.listFieldTaskItems(env.DEMO_ORGANIZATION_ID, 5)
    ]);

    return {
      summary: buildDashboardSummary({
        reportStatusCounts,
        openTasks,
        pendingQuestions,
        processingFailures: processingFailures.length,
        monthlyMetrics
      }),
      reviewReports: reviewReports.filter((report) =>
        ["pending_validation", "incomplete", "insufficient"].includes(
          report.status
        )
      ),
      openTasks: openTaskRows,
      pendingQuestions: pendingQuestionRows,
      processingFailures,
      fieldTasks
    };
  } catch (error) {
    return { error };
  }
}
