import type { ActivityReport, ReportStatus } from "@/lib/domain/types";

const headers = [
  "report_id",
  "raw_message_id",
  "status",
  "date",
  "location",
  "program",
  "activity_type",
  "people_reached",
  "families_reached",
  "volunteers_count",
  "items_delivered",
  "missing_items",
  "follow_ups",
  "next_action",
  "notes",
  "sensitive_data_detected",
  "validated_at"
];

export function buildReportsCsv(
  reports: ActivityReport[],
  options: { statuses: ReportStatus[] }
) {
  const rows = reports
    .filter((report) => options.statuses.includes(report.status))
    .map((report) => [
      report.id,
      report.rawMessageId,
      report.status,
      report.date,
      report.location,
      report.program,
      report.activity_type,
      report.people_reached,
      report.families_reached,
      report.volunteers_count,
      JSON.stringify(report.items_delivered),
      JSON.stringify(report.missing_items),
      JSON.stringify(report.follow_ups),
      report.next_action,
      report.notes,
      report.sensitive_data_detected,
      report.validatedAt
    ]);

  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

function csvCell(value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);

  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}
