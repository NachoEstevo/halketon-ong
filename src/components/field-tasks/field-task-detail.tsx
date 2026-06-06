import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { FieldTaskListItem } from "@/lib/domain/types";
import { statusLabel } from "@/components/field-tasks/field-task-board";

export function FieldTaskDetail({
  item,
  cancelAction,
  closeAction,
  retryAction
}: {
  item: FieldTaskListItem;
  cancelAction: (formData: FormData) => Promise<void>;
  closeAction: (formData: FormData) => Promise<void>;
  retryAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <section className="grid gap-5">
        <Panel title="Tarea">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Estado" value={statusLabel(item.task.status)} />
            <Field label="Prioridad" value={priorityLabel(item.task.priority)} />
            <Field label="Lugar" value={item.task.locationLabel ?? "Sin lugar"} />
            <Field
              label="Horario"
              value={
                item.task.scheduledStartAt
                  ? formatDate(item.task.scheduledStartAt)
                  : "Sin horario"
              }
            />
          </dl>
          {item.task.description ? (
            <p className="mt-5 text-sm leading-6 text-muted-foreground">
              {item.task.description}
            </p>
          ) : null}
        </Panel>

        <Panel title="Check-in">
          {item.latestCheckIn ? (
            <dl className="grid gap-4 sm:grid-cols-3">
              <Field label="Tipo" value={item.latestCheckIn.checkInType} />
              <Field label="Match" value={item.latestCheckIn.matchedStatus} />
              <Field label="Hora" value={formatDate(item.latestCheckIn.createdAt)} />
            </dl>
          ) : (
            <Empty text="Todavia no hay check-in del voluntario." />
          )}
        </Panel>

        <Panel title="Reporte vinculado">
          {item.report?.activityReportId ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">Parte recibido</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Estado: {item.report.status}
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href={`/dashboard/reports/${item.report.activityReportId}`}>
                  Ver parte
                </Link>
              </Button>
            </div>
          ) : (
            <Empty text="Cuando el voluntario reporte, el parte aparecera aca." />
          )}
        </Panel>
      </section>

      <aside className="grid content-start gap-5">
        <Panel title="Voluntario">
          <p className="font-medium">
            {item.contact.name ?? "Voluntario sin nombre"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.contact.phone ?? "Sin telefono"}
          </p>
          <p className="mt-4 rounded-2xl border border-border bg-background/70 p-3 text-sm text-muted-foreground">
            Traza solo envia la tarea cuando este numero abre la ventana por
            WhatsApp.
          </p>
        </Panel>

        <Panel title="Acciones">
          <div className="grid gap-3">
            <ActionForm action={retryAction} item={item} label="Reenviar tarea" />
            <ActionForm action={closeAction} item={item} label="Cerrar tarea" />
            <ActionForm
              action={cancelAction}
              item={item}
              label="Cancelar tarea"
              danger
            />
          </div>
        </Panel>
      </aside>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-border bg-background/65 p-4 text-sm text-muted-foreground">
      {text}
    </p>
  );
}

function ActionForm({
  action,
  item,
  label,
  danger = false
}: {
  action: (formData: FormData) => Promise<void>;
  item: FieldTaskListItem;
  label: string;
  danger?: boolean;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="fieldTaskId" value={item.task.id} />
      <input type="hidden" name="assignmentId" value={item.assignment.id} />
      <Button type="submit" variant={danger ? "danger" : "outline"} className="w-full">
        {label}
      </Button>
    </form>
  );
}

function priorityLabel(priority: string) {
  if (priority === "high") return "Alta";
  if (priority === "low") return "Baja";
  return "Normal";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}
