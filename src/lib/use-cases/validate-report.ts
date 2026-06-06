import "server-only";

import type { ActivityReport } from "@/lib/domain/types";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { syncReportOperations } from "@/lib/use-cases/sync-report-operations";

type ReportEdits = Partial<
  Pick<
    ActivityReport,
    | "date"
    | "location"
    | "program"
    | "activity_type"
    | "people_reached"
    | "families_reached"
    | "volunteers_count"
    | "items_delivered"
    | "missing_items"
    | "follow_ups"
    | "next_action"
    | "notes"
    | "sensitive_data_detected"
    | "missing_required_fields"
  >
>;

export interface ValidateReportInput {
  reportId: string;
  validatedBy?: string | null;
  edits: ReportEdits;
}

interface ValidateReportDependencies {
  repository?: {
    updateActivityReport: (
      reportId: string,
      updates: Record<string, unknown>
    ) => Promise<ActivityReport>;
  };
  syncReportOperations?: (report: ActivityReport) => Promise<unknown>;
  now?: () => Date;
}

export async function validateReport(
  input: ValidateReportInput,
  dependencies: ValidateReportDependencies = {}
) {
  const repository = dependencies.repository ?? createReportsRepository();
  const now = dependencies.now ?? (() => new Date());

  const report = await repository.updateActivityReport(input.reportId, {
    ...input.edits,
    status: "validated",
    missing_required_fields: input.edits.missing_required_fields ?? [],
    validated_at: now().toISOString(),
    validated_by: input.validatedBy ?? null
  });

  await (dependencies.syncReportOperations ?? syncReportOperations)(report);

  return report;
}
