import Link from "next/link";
import { MapPin, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { FieldTaskListItem, FieldTaskStatus } from "@/lib/domain/types";

const sections: Array<{ title: string; statuses: FieldTaskStatus[] }> = [
  { title: "Esperando check-in", statuses: ["awaiting_check_in", "checked_in"] },
  { title: "En campo", statuses: ["assigned", "reporting"] },
  { title: "Reportadas", statuses: ["reported", "needs_review"] },
  { title: "Cerradas", statuses: ["closed", "cancelled"] }
];

export function FieldTaskBoard({ items }: { items: FieldTaskListItem[] }) {
  return (
    <div className="grid gap-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map((section) => (
          <SummaryCard
            key={section.title}
            title={section.title}
            count={items.filter((item) => section.statuses.includes(item.task.status)).length}
          />
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        {sections.map((section) => (
          <div key={section.title} className="rounded-3xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">{section.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tareas reales segun estado operativo.
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-3">
              {items
                .filter((item) => section.statuses.includes(item.task.status))
                .map((item) => (
                  <TaskRow key={item.task.id} item={item} />
                ))}
              {items.filter((item) => section.statuses.includes(item.task.status)).length ===
              0 ? (
                <p className="rounded-2xl border border-dashed border-border bg-background/65 p-4 text-sm text-muted-foreground">
                  No hay tareas en este estado.
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function SummaryCard({ title, count }: { title: string; count: number }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <p className="mt-4 text-4xl font-semibold">{count}</p>
    </div>
  );
}

function TaskRow({ item }: { item: FieldTaskListItem }) {
  return (
    <Link
      href={`/dashboard/field-tasks/${item.task.id}`}
      className="group rounded-2xl border border-border bg-background/70 p-4 transition hover:border-primary/40"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{item.task.title}</p>
        <span className="rounded-full border border-border px-2 py-1 text-xs text-muted-foreground">
          {statusLabel(item.task.status)}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <UserRound className="h-4 w-4" aria-hidden />
          {item.contact.name ?? item.contact.phone ?? "Voluntario sin nombre"}
        </span>
        <span className="inline-flex items-center gap-2">
          <MapPin className="h-4 w-4" aria-hidden />
          {item.task.locationLabel ?? "Sin lugar definido"}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs font-medium uppercase text-muted-foreground">
          {item.task.scheduledStartAt
            ? formatDate(item.task.scheduledStartAt)
            : "Sin horario"}
        </span>
        <Button asChild size="sm" variant="outline">
          <span>Ver</span>
        </Button>
      </div>
    </Link>
  );
}

export function statusLabel(status: FieldTaskStatus) {
  const labels: Record<FieldTaskStatus, string> = {
    draft: "Borrador",
    ready: "Lista",
    awaiting_check_in: "Esperando check-in",
    checked_in: "Check-in recibido",
    assigned: "Asignada",
    reporting: "En reporte",
    reported: "Reportada",
    needs_review: "Revisar",
    closed: "Cerrada",
    cancelled: "Cancelada"
  };

  return labels[status];
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}
