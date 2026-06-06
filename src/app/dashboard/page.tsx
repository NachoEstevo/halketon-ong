import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { DashboardSummary } from "@/components/dashboard/dashboard-summary";
import { OnboardingHandoffBanner } from "@/components/onboarding/onboarding-handoff-banner";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import type { OnboardingState } from "@/lib/domain/types";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";
import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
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
      <OnboardingHandoffBanner
        organizationId={result.organizationId}
        state={result.onboardingState}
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
    const organizationId = env.DEMO_ORGANIZATION_ID;

    const [
      onboardingState,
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
      loadOnboardingState(organizationId),
      reportsRepository.countReportsByStatus(organizationId),
      operationsRepository.countOpenFollowUpTasks(organizationId),
      operationsRepository.countPendingMissingFieldQuestions(organizationId),
      reportsRepository.computeMonthlyMetrics(organizationId, month),
      reportsRepository.listActivityReports({
        organizationId,
        limit: 6
      }),
      operationsRepository.listOpenFollowUpTasksForOrganization(organizationId, 6),
      operationsRepository.listPendingQuestionsForOrganization(organizationId, 6),
      reportsRepository.listRecentProcessingFailures(organizationId, 5),
      fieldTasksRepository.listFieldTaskItems(organizationId, 5)
    ]);

    return {
      organizationId,
      onboardingState,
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

async function loadOnboardingState(
  organizationId: string
): Promise<OnboardingState | null> {
  try {
    return await createOnboardingRepository().getOnboardingState(
      organizationId
    );
  } catch {
    return null;
  }
}
