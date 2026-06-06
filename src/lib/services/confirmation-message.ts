import type { ExtractedActivityReport } from "@/lib/domain/types";

export function buildConfirmationMessage(report: ExtractedActivityReport) {
  if (!report.is_activity_report) {
    return `No pude registrar un parte completo. ${questionForMissingField(
      report.missing_required_fields[0]
    )}`;
  }

  const fields = [
    report.location,
    report.activity_type,
    report.people_reached ? `${report.people_reached} personas` : null,
    firstDeliveredItem(report),
    followUpSummary(report)
  ].filter(Boolean);

  return `Registrado. Detecte: ${fields.join(
    " · "
  )}. Pendiente de validacion.`;
}

function firstDeliveredItem(report: ExtractedActivityReport) {
  const item = report.items_delivered[0];

  if (!item) {
    return null;
  }

  return item.quantity ? `${item.quantity} ${item.item}` : item.item;
}

function followUpSummary(report: ExtractedActivityReport) {
  const quantity = report.follow_ups.reduce(
    (sum, followUp) => sum + (followUp.quantity ?? 1),
    0
  );

  return quantity > 0 ? `${quantity} seguimientos` : null;
}

function questionForMissingField(field: string | undefined) {
  if (field === "activity_type") {
    return "¿Que actividad realizaron?";
  }

  if (field === "location") {
    return "¿En que sede o lugar fue?";
  }

  if (field === "people_reached") {
    return "¿Cuantas personas participaron aproximadamente?";
  }

  return "¿Me mandas un poco mas de informacion?";
}
