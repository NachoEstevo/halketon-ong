import "server-only";

import type {
  ActivityReport,
  FollowUpTask,
  MissingFieldQuestion
} from "@/lib/domain/types";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import {
  buildFollowUpTaskDrafts,
  buildMissingFieldQuestionDrafts
} from "@/lib/services/report-operations";

interface SyncReportOperationsDependencies {
  repository?: {
    syncMissingFieldQuestions(input: {
      report: ActivityReport;
      questions: ReturnType<typeof buildMissingFieldQuestionDrafts>;
    }): Promise<MissingFieldQuestion[]>;
    syncFollowUpTasks(input: {
      report: ActivityReport;
      tasks: ReturnType<typeof buildFollowUpTaskDrafts>;
    }): Promise<FollowUpTask[]>;
  };
}

export async function syncReportOperations(
  report: ActivityReport,
  dependencies: SyncReportOperationsDependencies = {}
) {
  const repository =
    dependencies.repository ?? createReportOperationsRepository();
  const questions = buildMissingFieldQuestionDrafts(report);
  const tasks = buildFollowUpTaskDrafts(report);

  const [missingFieldQuestions, followUpTasks] = await Promise.all([
    repository.syncMissingFieldQuestions({ report, questions }),
    repository.syncFollowUpTasks({ report, tasks })
  ]);

  return {
    missingFieldQuestions,
    followUpTasks
  };
}
