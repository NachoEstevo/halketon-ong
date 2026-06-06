const reportUpdateColumns = {
  status: "",
  confidence: "::numeric",
  date: "::date",
  location: "",
  program: "",
  activity_type: "",
  people_reached: "",
  families_reached: "",
  volunteers_count: "",
  items_delivered: "::jsonb",
  missing_items: "::jsonb",
  follow_ups: "::jsonb",
  next_action: "",
  notes: "",
  sensitive_data_detected: "",
  missing_required_fields: "::text[]",
  validated_at: "::timestamptz",
  validated_by: ""
} as const;

export function buildReportUpdate(updates: Record<string, unknown>) {
  const assignments: string[] = [];
  const params: unknown[] = [];

  for (const [column, value] of Object.entries(updates)) {
    if (value === undefined || !(column in reportUpdateColumns)) {
      continue;
    }

    params.push(encodeReportValue(column, value));
    assignments.push(
      `${column} = $${params.length}${reportUpdateColumns[column as keyof typeof reportUpdateColumns]}`
    );
  }

  return { assignments, params };
}

function encodeReportValue(column: string, value: unknown) {
  return ["items_delivered", "missing_items", "follow_ups"].includes(column)
    ? JSON.stringify(value ?? [])
    : value;
}
