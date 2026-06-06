import { ReportOperatorPanel } from "@/components/reports/report-operator-panel";
import { ReportSourcePanel } from "@/components/reports/report-source-panel";
import { ReportValidationPanel } from "@/components/reports/report-validation-panel";
import type {
  ActivityReport,
  FollowUpTask,
  MissingFieldQuestion,
  RawMessage
} from "@/lib/domain/types";

export function ReportDetailForm({
  report,
  rawMessage,
  missingFieldQuestions,
  followUpTasks,
  action,
  adminAction,
  closeTaskAction
}: {
  report: ActivityReport;
  rawMessage: RawMessage | null;
  missingFieldQuestions: MissingFieldQuestion[];
  followUpTasks: FollowUpTask[];
  action: (formData: FormData) => Promise<void>;
  adminAction: (formData: FormData) => Promise<void>;
  closeTaskAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr_0.9fr]">
      <ReportSourcePanel rawMessage={rawMessage} />
      <ReportValidationPanel report={report} action={action} />
      <ReportOperatorPanel
        report={report}
        questions={missingFieldQuestions}
        tasks={followUpTasks}
        adminAction={adminAction}
        closeTaskAction={closeTaskAction}
      />
    </div>
  );
}
