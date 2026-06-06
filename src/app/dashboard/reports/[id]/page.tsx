import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { ReportDetailForm } from "@/components/reports/report-detail-form";
import { ConfigError } from "@/components/ui/config-error";
import { Button } from "@/components/ui/button";
import type { ReportAdminAction } from "@/lib/domain/types";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { applyAdminReportAction } from "@/lib/use-cases/admin-report-action";
import { validateReport } from "@/lib/use-cases/validate-report";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await loadReportDetail(id);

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
        eyebrow="Cockpit de revision"
        title={result.detail.report.activity_type ?? "Revision de parte"}
        description="Validar fuente, datos extraidos y trabajo operativo antes de actualizar metricas."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/reports">Volver a bandeja</Link>
          </Button>
        }
      />
      <ReportDetailForm
        report={result.detail.report}
        rawMessage={result.detail.rawMessage}
        missingFieldQuestions={result.missingFieldQuestions}
        followUpTasks={result.followUpTasks}
        action={approveReport}
        adminAction={handleAdminAction}
        closeTaskAction={closeFollowUpTask}
      />
    </AppShell>
  );
}

async function loadReportDetail(id: string) {
  try {
    const reportsRepository = createReportsRepository();
    const operationsRepository = createReportOperationsRepository();
    const [detail, missingFieldQuestions, followUpTasks] = await Promise.all([
      reportsRepository.getActivityReportDetail(id),
      operationsRepository.listMissingFieldQuestions(id),
      operationsRepository.listFollowUpTasks(id)
    ]);

    return { detail, missingFieldQuestions, followUpTasks };
  } catch (error) {
    return { error };
  }
}

async function approveReport(formData: FormData) {
  "use server";

  const reportId = requiredString(formData, "reportId");
  await validateReport({
    reportId,
    validatedBy: null,
    edits: {
      date: optionalString(formData, "date"),
      location: optionalString(formData, "location"),
      program: optionalString(formData, "program"),
      activity_type: optionalString(formData, "activity_type"),
      people_reached: optionalNumber(formData, "people_reached"),
      families_reached: optionalNumber(formData, "families_reached"),
      volunteers_count: optionalNumber(formData, "volunteers_count"),
      notes: optionalString(formData, "notes")
    }
  });
  revalidatePath("/dashboard/reports");
  redirect("/dashboard/reports");
}

async function handleAdminAction(formData: FormData) {
  "use server";

  const reportId = requiredString(formData, "reportId");
  const action = reportAdminAction(formData);

  await applyAdminReportAction({ reportId, action });
  revalidatePath("/dashboard/reports");
  revalidatePath(`/dashboard/reports/${reportId}`);
  redirect(`/dashboard/reports/${reportId}`);
}

async function closeFollowUpTask(formData: FormData) {
  "use server";

  const reportId = requiredString(formData, "reportId");
  const taskId = requiredString(formData, "taskId");

  await createReportOperationsRepository().closeFollowUpTask(taskId);
  revalidatePath("/dashboard/reports");
  revalidatePath(`/dashboard/reports/${reportId}`);
  redirect(`/dashboard/reports/${reportId}`);
}

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Campo requerido: ${key}`);
  }
  return value;
}

function optionalString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalNumber(formData: FormData, key: string) {
  const value = optionalString(formData, key);
  return value ? Number(value) : null;
}

function reportAdminAction(formData: FormData): ReportAdminAction {
  const action = requiredString(formData, "adminAction");

  if (
    action === "discard" ||
    action === "mark_duplicate" ||
    action === "request_clarification"
  ) {
    return action;
  }

  throw new Error(`Accion invalida: ${action}`);
}
