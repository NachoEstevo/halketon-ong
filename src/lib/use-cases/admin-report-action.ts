import "server-only";

import type {
  ActivityReport,
  FollowUpTask,
  MissingFieldQuestion,
  RawMessage,
  ReportAdminAction
} from "@/lib/domain/types";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { sendKapsoText } from "@/lib/services/kapso-provider";
import { firstClarificationQuestion } from "@/lib/services/report-operations";
import { syncReportOperations } from "@/lib/use-cases/sync-report-operations";

interface ReportDetail {
  report: ActivityReport;
  rawMessage: RawMessage | null;
}

interface AdminReportActionInput {
  reportId: string;
  action: ReportAdminAction;
}

interface AdminReportActionDependencies {
  reportsRepository?: {
    getActivityReportDetail(reportId: string): Promise<ReportDetail>;
    updateActivityReport(
      reportId: string,
      updates: Record<string, unknown>
    ): Promise<ActivityReport>;
  };
  operationsRepository?: {
    cancelOpenFollowUpTasks(reportId: string): Promise<FollowUpTask[]>;
    dismissPendingQuestions(reportId: string): Promise<MissingFieldQuestion[]>;
  };
  syncReportOperations?: (report: ActivityReport) => Promise<unknown>;
  sendClarification?: (message: { to: string; body: string }) => Promise<unknown>;
}

export async function applyAdminReportAction(
  input: AdminReportActionInput,
  dependencies: AdminReportActionDependencies = {}
) {
  const reportsRepository =
    dependencies.reportsRepository ?? createReportsRepository();
  const operationsRepository =
    dependencies.operationsRepository ?? createReportOperationsRepository();

  if (input.action === "discard") {
    const report = await reportsRepository.updateActivityReport(input.reportId, {
      status: "discarded"
    });
    await Promise.all([
      operationsRepository.cancelOpenFollowUpTasks(input.reportId),
      operationsRepository.dismissPendingQuestions(input.reportId)
    ]);
    return { report, clarificationSent: false };
  }

  if (input.action === "mark_duplicate") {
    const report = await reportsRepository.updateActivityReport(input.reportId, {
      status: "duplicate"
    });
    await Promise.all([
      operationsRepository.cancelOpenFollowUpTasks(input.reportId),
      operationsRepository.dismissPendingQuestions(input.reportId)
    ]);
    return { report, clarificationSent: false };
  }

  const detail = await reportsRepository.getActivityReportDetail(input.reportId);
  const question = firstClarificationQuestion(detail.report);
  const report = await reportsRepository.updateActivityReport(input.reportId, {
    status: "incomplete",
    next_action: question
  });
  await (dependencies.syncReportOperations ?? syncReportOperations)(report);

  if (detail.rawMessage?.senderPhone) {
    await (dependencies.sendClarification ?? sendKapsoText)({
      to: detail.rawMessage.senderPhone,
      body: question
    });

    return { report, clarificationSent: true };
  }

  return { report, clarificationSent: false };
}
