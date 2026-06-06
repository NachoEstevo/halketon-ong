import Link from "next/link";

import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { FieldTaskBoard } from "@/components/field-tasks/field-task-board";
import { Button } from "@/components/ui/button";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";

export const dynamic = "force-dynamic";

export default async function FieldTasksPage() {
  const result = await loadFieldTasks();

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
        title="Tareas de campo"
        description="Planificacion, check-ins y reportes vinculados a voluntarios por WhatsApp."
        actions={
          <Button asChild>
            <Link href="/dashboard/field-tasks/new">Nueva tarea</Link>
          </Button>
        }
      />
      <FieldTaskBoard items={result.items} />
    </AppShell>
  );
}

async function loadFieldTasks() {
  try {
    const env = getAppEnv();
    const items = await createFieldTasksRepository().listFieldTaskItems(
      env.DEMO_ORGANIZATION_ID,
      100
    );
    return { items };
  } catch (error) {
    return { error };
  }
}
