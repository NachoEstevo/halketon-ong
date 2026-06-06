import { redirect } from "next/navigation";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { FieldTaskForm } from "@/components/field-tasks/field-task-form";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createContactsRepository } from "@/lib/persistence/contacts-repository";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";

export const dynamic = "force-dynamic";

export default async function NewFieldTaskPage() {
  const result = await loadContacts();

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
        eyebrow="Coordinacion"
        title="Nueva tarea de campo"
        description="Crea una tarea real. Traza esperara el check-in del voluntario antes de enviar detalles por WhatsApp."
      />
      <FieldTaskForm contacts={result.contacts} action={createFieldTask} />
    </AppShell>
  );
}

async function loadContacts() {
  try {
    const env = getAppEnv();
    const contacts = await createContactsRepository().listActiveVolunteers(
      env.DEMO_ORGANIZATION_ID
    );
    return { contacts };
  } catch (error) {
    return { error };
  }
}

async function createFieldTask(formData: FormData) {
  "use server";

  const env = getAppEnv();
  const contactsRepository = createContactsRepository();
  const contactId =
    optionalString(formData, "contactId") ??
    (
      await contactsRepository.createContact({
        organizationId: env.DEMO_ORGANIZATION_ID,
        name: requiredString(formData, "contactName"),
        phone: requiredString(formData, "contactPhone")
      })
    ).id;
  const title = requiredString(formData, "title");
  const description = optionalString(formData, "description");
  const locationLabel = optionalString(formData, "locationLabel");
  const scheduledStartAt = optionalDateTime(formData, "scheduledStartAt");

  const result = await createFieldTasksRepository().createFieldTaskWithAssignment({
    organizationId: env.DEMO_ORGANIZATION_ID,
    title,
    description,
    locationLabel,
    scheduledStartAt,
    contactId,
    priority: priority(formData),
    createdBy: null,
    assignmentMessage: [title, locationLabel, description].filter(Boolean).join(". ")
  });

  redirect(`/dashboard/field-tasks/${result.task.id}`);
}

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Campo requerido: ${key}`);
  }
  return value.trim();
}

function optionalString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalDateTime(formData: FormData, key: string) {
  const value = optionalString(formData, key);
  return value ? new Date(value).toISOString() : null;
}

function priority(formData: FormData) {
  const value = optionalString(formData, "priority");
  if (value === "low" || value === "high") return value;
  return "normal";
}
