import type {
  ActivityReport,
  FollowUp,
  ReportItem
} from "@/lib/domain/types";

export interface MissingFieldQuestionDraft {
  field: string;
  questionText: string;
}

export interface FollowUpTaskDraft {
  sourceKey: string;
  title: string;
  description: string | null;
}

const questionByField: Record<string, string> = {
  activity_type: "Que actividad realizaron?",
  date: "Que dia se realizo la actividad?",
  families_reached: "Cuantas familias alcanzaron aproximadamente?",
  follow_ups: "Que seguimiento operativo queda pendiente?",
  location: "En que sede, barrio o lugar fue?",
  people_reached: "Cuantas personas participaron aproximadamente?",
  program: "A que programa corresponde?",
  volunteers_count: "Cuantos voluntarios participaron?"
};

export function buildMissingFieldQuestionDrafts(
  report: Pick<ActivityReport, "missing_required_fields">
): MissingFieldQuestionDraft[] {
  return unique(report.missing_required_fields)
    .filter((field) => field.trim().length > 0)
    .map((field) => ({
      field,
      questionText: questionByField[field] ?? `Que dato falta para ${field}?`
    }));
}

export function buildFollowUpTaskDrafts(
  report: Pick<ActivityReport, "follow_ups" | "missing_items" | "next_action">
): FollowUpTaskDraft[] {
  return [
    ...report.follow_ups.map(followUpTask),
    ...report.missing_items.map(missingItemTask),
    ...nextActionTask(report.next_action)
  ];
}

export function firstClarificationQuestion(report: ActivityReport) {
  return (
    buildMissingFieldQuestionDrafts(report)[0]?.questionText ??
    "Me mandas un poco mas de informacion para completar el parte?"
  );
}

function followUpTask(followUp: FollowUp, index: number): FollowUpTaskDraft {
  const quantity = followUp.quantity ? `${followUp.quantity} - ` : "";
  const sensitivity = followUp.sensitive ? "Revisar con cuidado. " : "";

  return {
    sourceKey: sourceKey("follow-up", index, followUp.description),
    title: `Seguimiento: ${shortText(followUp.description)}`,
    description: `${sensitivity}${quantity}${followUp.description}`
  };
}

function missingItemTask(item: ReportItem, index: number): FollowUpTaskDraft {
  const quantity = item.quantity ? `${item.quantity} ` : "";
  const estimate = item.estimated ? "Cantidad estimada. " : "";

  return {
    sourceKey: sourceKey("missing-item", index, item.item),
    title: `Resolver faltante: ${shortText(item.item)}`,
    description: `${estimate}Falta ${quantity}${item.item}.`.trim()
  };
}

function nextActionTask(nextAction: string | null): FollowUpTaskDraft[] {
  if (!nextAction?.trim()) {
    return [];
  }

  return [
    {
      sourceKey: sourceKey("next-action", 0, nextAction),
      title: `Proxima accion: ${shortText(nextAction)}`,
      description: nextAction
    }
  ];
}

function shortText(value: string) {
  return value.length > 70 ? `${value.slice(0, 67)}...` : value;
}

function sourceKey(prefix: string, index: number, value: string) {
  const normalized = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

  return `${prefix}:${index}:${normalized || "item"}`;
}

function unique(values: string[]) {
  return Array.from(new Set(values));
}
