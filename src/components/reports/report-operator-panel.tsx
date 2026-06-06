import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import type {
  ActivityReport,
  FollowUpTask,
  MissingFieldQuestion
} from "@/lib/domain/types";

export function ReportOperatorPanel({
  report,
  questions,
  tasks,
  adminAction,
  closeTaskAction
}: {
  report: ActivityReport;
  questions: MissingFieldQuestion[];
  tasks: FollowUpTask[];
  adminAction: (formData: FormData) => Promise<void>;
  closeTaskAction: (formData: FormData) => Promise<void>;
}) {
  const pendingQuestions = questions.filter(
    (question) => question.status === "pending"
  );
  const openTasks = tasks.filter((task) => task.status === "open");

  return (
    <aside className="grid gap-5">
      <section className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Operador</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Faltantes, tareas y decisiones del coordinador.
            </p>
          </div>
          <StatusPill status={report.status} />
        </div>

        {report.next_action ? (
          <div className="mt-5 rounded-2xl border border-info/20 bg-info/10 p-4">
            <p className="text-xs font-medium uppercase text-info">
              Proxima accion
            </p>
            <p className="mt-2 text-sm leading-6">{report.next_action}</p>
          </div>
        ) : null}

        <div className="mt-5 grid gap-5">
          <QuestionList questions={pendingQuestions} />
          <TaskList
            reportId={report.id}
            tasks={openTasks}
            closeTaskAction={closeTaskAction}
          />
          <AdminActions reportId={report.id} adminAction={adminAction} />
        </div>
      </section>
    </aside>
  );
}

function QuestionList({ questions }: { questions: MissingFieldQuestion[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">Preguntas pendientes</h3>
      <div className="mt-3 grid gap-2">
        {questions.length > 0 ? (
          questions.map((question) => (
            <div
              key={question.id}
              className="rounded-2xl border border-border bg-background/65 p-3"
            >
              <p className="text-sm leading-6">{question.questionText}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Campo: {question.field}
              </p>
            </div>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-background/65 p-3 text-sm text-muted-foreground">
            Sin preguntas pendientes.
          </p>
        )}
      </div>
    </div>
  );
}

function TaskList({
  reportId,
  tasks,
  closeTaskAction
}: {
  reportId: string;
  tasks: FollowUpTask[];
  closeTaskAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">Tareas abiertas</h3>
      <div className="mt-3 grid gap-2">
        {tasks.length > 0 ? (
          tasks.map((task) => (
            <form
              key={task.id}
              action={closeTaskAction}
              className="rounded-2xl border border-border bg-background/65 p-3"
            >
              <input type="hidden" name="reportId" value={reportId} />
              <input type="hidden" name="taskId" value={task.id} />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{task.title}</p>
                  {task.description ? (
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {task.description}
                    </p>
                  ) : null}
                </div>
                <Button type="submit" size="sm" variant="outline">
                  Cerrar
                </Button>
              </div>
            </form>
          ))
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-background/65 p-3 text-sm text-muted-foreground">
            Sin tareas abiertas.
          </p>
        )}
      </div>
    </div>
  );
}

function AdminActions({
  reportId,
  adminAction
}: {
  reportId: string;
  adminAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={adminAction} className="grid gap-2">
      <input type="hidden" name="reportId" value={reportId} />
      <Button
        type="submit"
        name="adminAction"
        value="request_clarification"
        variant="secondary"
      >
        Pedir aclaracion
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="submit"
          name="adminAction"
          value="mark_duplicate"
          variant="outline"
        >
          Duplicado
        </Button>
        <Button
          type="submit"
          name="adminAction"
          value="discard"
          variant="danger"
        >
          Descartar
        </Button>
      </div>
    </form>
  );
}
