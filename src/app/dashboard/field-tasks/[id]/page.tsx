import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { FieldTaskDetail } from "@/components/field-tasks/field-task-detail";
import { Button } from "@/components/ui/button";
import { ConfigError } from "@/components/ui/config-error";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";
import { buildAssignmentMessage } from "@/lib/services/field-task-messages";
import { sendKapsoText } from "@/lib/services/kapso-provider";

export const dynamic = "force-dynamic";

export default async function FieldTaskDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await loadFieldTask(id);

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
        eyebrow="Tarea de campo"
        title={result.item.task.title}
        description="Seguimiento de check-in, asignacion por WhatsApp y reporte final."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/field-tasks">Volver</Link>
          </Button>
        }
      />
      <FieldTaskDetail
        item={result.item}
        cancelAction={cancelTask}
        closeAction={closeTask}
        retryAction={retryAssignment}
      />
    </AppShell>
  );
}

async function loadFieldTask(id: string) {
  try {
    const item = await createFieldTasksRepository().getFieldTaskItem(id);
    return { item };
  } catch (error) {
    return { error };
  }
}

async function cancelTask(formData: FormData) {
  "use server";

  const assignmentId = requiredString(formData, "assignmentId");
  const fieldTaskId = requiredString(formData, "fieldTaskId");
  await createFieldTasksRepository().updateAssignmentStatus(
    assignmentId,
    "cancelled"
  );
  revalidatePath("/dashboard/field-tasks");
  redirect(`/dashboard/field-tasks/${fieldTaskId}`);
}

async function closeTask(formData: FormData) {
  "use server";

  const assignmentId = requiredString(formData, "assignmentId");
  const fieldTaskId = requiredString(formData, "fieldTaskId");
  await createFieldTasksRepository().updateAssignmentStatus(assignmentId, "closed");
  revalidatePath("/dashboard/field-tasks");
  redirect(`/dashboard/field-tasks/${fieldTaskId}`);
}

async function retryAssignment(formData: FormData) {
  "use server";

  const fieldTaskId = requiredString(formData, "fieldTaskId");
  const repository = createFieldTasksRepository();
  const item = await repository.getFieldTaskItem(fieldTaskId);

  if (!item.contact.phone) {
    throw new Error("El voluntario no tiene telefono.");
  }

  const body = buildAssignmentMessage(item);
  const response = await sendKapsoText({ to: item.contact.phone, body });
  await repository.markAssignmentSent({
    assignmentId: item.assignment.id,
    assignmentMessage: body,
    whatsappMessageId: whatsappMessageId(response)
  });
  revalidatePath("/dashboard/field-tasks");
  redirect(`/dashboard/field-tasks/${fieldTaskId}`);
}

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Campo requerido: ${key}`);
  }
  return value.trim();
}

function whatsappMessageId(response: unknown) {
  if (!response || typeof response !== "object") return null;
  const messages = (response as { messages?: Array<{ id?: unknown }> }).messages;
  const id = messages?.[0]?.id;
  return typeof id === "string" ? id : null;
}
