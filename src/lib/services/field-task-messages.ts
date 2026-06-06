import type {
  FieldTaskListItem,
  InboundMessage,
  VolunteerCheckInType
} from "@/lib/domain/types";

const arrivalPatterns = [
  /\bllegu[eé]\b/i,
  /\bllegamos\b/i,
  /\bestoy en\b/i,
  /\bya estoy\b/i,
  /\bestamos en\b/i,
  /\barriv/i
];

const greetingPatterns = [
  /\bhola\b/i,
  /\bbuenas\b/i,
  /\bbuen dia\b/i,
  /\bbuen d[ií]a\b/i,
  /\bcheck[ -]?in\b/i
];

const completionPatterns = [
  /\bterminamos\b/i,
  /\bfinalizamos\b/i,
  /\bentregamos\b/i,
  /\bvinieron\b/i,
  /\basistieron\b/i,
  /\bfaltaron\b/i
];

export function looksLikeCheckIn(message: InboundMessage) {
  return checkInTypeForMessage(message) !== null;
}

export function checkInTypeForMessage(
  message: InboundMessage
): VolunteerCheckInType | null {
  if (message.messageType === "location") {
    return "location";
  }

  const text = message.text?.trim() ?? "";
  if (!text || completionPatterns.some((pattern) => pattern.test(text))) {
    return null;
  }

  if (arrivalPatterns.some((pattern) => pattern.test(text))) {
    return "arrival";
  }

  if (greetingPatterns.some((pattern) => pattern.test(text))) {
    return "greeting";
  }

  return null;
}

export function buildAssignmentMessage(item: FieldTaskListItem) {
  const volunteerName = item.contact.name ?? "voluntario";
  const task = item.task;
  const details = [
    `Hola ${volunteerName}. Tarea asignada:`,
    task.title,
    task.locationLabel ? `Lugar: ${task.locationLabel}` : null,
    task.scheduledStartAt ? `Horario: ${formatDateTime(task.scheduledStartAt)}` : null,
    task.description ? `Indicaciones: ${task.description}` : null,
    "",
    "Cuando termines, mandame un audio o mensaje con lo que paso, cantidad de personas/familias, entregas, faltantes y seguimientos."
  ].filter((line) => line !== null);

  return details.join("\n");
}

export function buildNoAssignmentMessage() {
  return "Hola. Recibi tu mensaje, pero no encontre una tarea pendiente para tu numero. Le aviso al coordinador para revisar.";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Argentina/Buenos_Aires"
  }).format(new Date(value));
}
