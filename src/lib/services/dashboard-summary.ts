import type { ReportStatus } from "@/lib/domain/types";
import type { MonthlyMetrics } from "@/lib/persistence/reports-repository";

export type ReportStatusCounts = Record<ReportStatus, number>;

export interface DashboardSummaryInput {
  reportStatusCounts: ReportStatusCounts;
  openTasks: number;
  pendingQuestions: number;
  processingFailures: number;
  monthlyMetrics: MonthlyMetrics;
}

export function buildDashboardSummary(input: DashboardSummaryInput) {
  return {
    needsReview:
      input.reportStatusCounts.pending_validation +
      input.reportStatusCounts.incomplete +
      input.reportStatusCounts.insufficient,
    pendingValidation: input.reportStatusCounts.pending_validation,
    incomplete: input.reportStatusCounts.incomplete,
    insufficient: input.reportStatusCounts.insufficient,
    validatedThisMonth: input.monthlyMetrics.activitiesRegistered,
    peopleReached: input.monthlyMetrics.peopleReached,
    familiesReached: input.monthlyMetrics.familiesReached,
    openTasks: input.openTasks,
    pendingQuestions: input.pendingQuestions,
    processingFailures: input.processingFailures
  };
}
