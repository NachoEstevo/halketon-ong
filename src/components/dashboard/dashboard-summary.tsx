import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  MapPin,
  UsersRound
} from "lucide-react";
import type { ReactNode } from "react";

import { statusLabel } from "@/components/field-tasks/field-task-board";
import { StatusPill } from "@/components/ui/status-pill";
import { WorkQueuePanel } from "@/components/dashboard/work-queue-panel";
import type {
  ActivityReport,
  FieldTaskListItem,
  FollowUpTask,
  MissingFieldQuestion,
  RawMessage
} from "@/lib/domain/types";
import type { buildDashboardSummary } from "@/lib/services/dashboard-summary";

type Summary = ReturnType<typeof buildDashboardSummary>;

export function DashboardSummary({
  summary,
  reviewReports,
  openTasks,
  pendingQuestions,
  processingFailures,
  fieldTasks
}: {
  summary: Summary;
  reviewReports: ActivityReport[];
  openTasks: FollowUpTask[];
  pendingQuestions: MissingFieldQuestion[];
  processingFailures: RawMessage[];
  fieldTasks: FieldTaskListItem[];
}) {
  return (
    <div className="grid gap-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Necesitan revision"
          value={summary.needsReview}
          detail={`${summary.pendingValidation} pendientes`}
          icon={<Clock3 className="h-4 w-4" aria-hidden />}
        />
        <MetricCard
          label="Validadas este mes"
          value={summary.validatedThisMonth}
          detail={`${summary.peopleReached} personas`}
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden />}
        />
        <MetricCard
          label="Seguimientos abiertos"
          value={summary.openTasks}
          detail={`${summary.pendingQuestions} preguntas pendientes`}
          icon={<UsersRound className="h-4 w-4" aria-hidden />}
        />
        <MetricCard
          label="Fallos de proceso"
          value={summary.processingFailures}
          detail="Requieren revision tecnica"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden />}
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <WorkQueuePanel
          title="Cola de partes"
          description="Registros que todavia no actualizan metricas finales."
          actionHref="/dashboard/reports"
          actionLabel="Abrir bandeja"
          empty="No hay partes pendientes de revision."
        >
          {reviewReports.length > 0 ? (
            <div className="divide-y divide-border">
              {reviewReports.map((report) => (
                <Link
                  key={report.id}
                  href={`/dashboard/reports/${report.id}`}
                  className="group grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">
                        {report.activity_type ?? "Actividad sin clasificar"}
                      </p>
                      <StatusPill status={report.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {report.location ?? "Sin sede"} ·{" "}
                      {report.date ?? "Sin fecha"} · confianza{" "}
                      {Math.round(report.confidence * 100)}%
                    </p>
                  </div>
                  <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground">
                    Revisar
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </WorkQueuePanel>

        <WorkQueuePanel
          title="Preguntas faltantes"
          description="Datos necesarios para completar partes incompletos."
          empty="No hay preguntas pendientes."
        >
          {pendingQuestions.length > 0 ? (
            <div className="grid gap-3">
              {pendingQuestions.map((question) => (
                <div
                  key={question.id}
                  className="rounded-2xl border border-border bg-background/65 p-4"
                >
                  <p className="text-sm font-medium">{question.questionText}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Campo: {question.field}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </WorkQueuePanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <WorkQueuePanel
          title="Tareas de campo"
          description="Check-ins, asignaciones y reportes de voluntarios."
          actionHref="/dashboard/field-tasks"
          actionLabel="Abrir"
          empty="No hay tareas de campo activas."
        >
          {fieldTasks.length > 0 ? (
            <div className="grid gap-3">
              {fieldTasks.map((item) => (
                <Link
                  key={item.task.id}
                  href={`/dashboard/field-tasks/${item.task.id}`}
                  className="group rounded-2xl border border-border bg-background/65 p-4 transition hover:border-primary/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{item.task.title}</p>
                    <span className="rounded-full border border-border px-2 py-1 text-xs text-muted-foreground">
                      {statusLabel(item.task.status)}
                    </span>
                  </div>
                  <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
                    <span>{fieldTaskContext(item)}</span>
                  </p>
                </Link>
              ))}
            </div>
          ) : null}
        </WorkQueuePanel>

        <WorkQueuePanel
          title="Seguimientos abiertos"
          description="Tareas operativas detectadas desde los partes."
          empty="No hay tareas abiertas."
        >
          {openTasks.length > 0 ? (
            <div className="grid gap-3">
              {openTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl border border-border bg-background/65 p-4"
                >
                  <p className="text-sm font-medium">{task.title}</p>
                  {task.description ? (
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {task.description}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </WorkQueuePanel>

        <WorkQueuePanel
          title="Procesamiento"
          description="Mensajes que no pudieron convertirse en parte."
          empty="No hay fallos recientes de procesamiento."
        >
          {processingFailures.length > 0 ? (
            <div className="grid gap-3">
              {processingFailures.map((message) => (
                <div
                  key={message.id}
                  className="rounded-2xl border border-danger/25 bg-danger/5 p-4"
                >
                  <p className="text-sm font-medium">
                    {message.messageType} · {message.receivedAt}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {message.processingError ?? "Error no informado."}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </WorkQueuePanel>
      </div>
    </div>
  );
}

function fieldTaskContext(item: FieldTaskListItem) {
  const volunteer = item.contact.name ?? item.contact.phone ?? "Sin voluntario";
  const place = item.task.locationLabel ?? "Sin lugar";
  const time = item.task.scheduledStartAt
    ? formatDate(item.task.scheduledStartAt)
    : "Sin horario";
  return `${volunteer} · ${place} · ${time}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}

function MetricCard({
  label,
  value,
  detail,
  icon
}: {
  label: string;
  value: number;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-4 text-muted-foreground">
        <dt className="text-sm font-medium">{label}</dt>
        {icon}
      </div>
      <dd className="mt-5 text-4xl font-semibold">{value}</dd>
      <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
