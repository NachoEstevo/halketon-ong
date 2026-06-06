import type {
  FieldTask,
  FieldTaskAssignment,
  FieldTaskListItem,
  FieldTaskReport,
  VolunteerCheckIn,
  VolunteerCheckInMatchedStatus,
  VolunteerCheckInType
} from "@/lib/domain/types";
import { mapContactRow, type ContactRow } from "@/lib/persistence/contacts-repository";

export type FieldTaskRow = {
  id: string;
  organization_id: string;
  title: string;
  description: string | null;
  location_label: string | null;
  scheduled_start_at: string | Date | null;
  scheduled_end_at: string | Date | null;
  status: FieldTask["status"];
  priority: FieldTask["priority"];
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

export type FieldTaskAssignmentRow = {
  id: string;
  organization_id: string;
  field_task_id: string;
  contact_id: string;
  status: FieldTaskAssignment["status"];
  assignment_message: string | null;
  assigned_at: string | Date | null;
  delivered_at: string | Date | null;
  last_whatsapp_message_id: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

export type VolunteerCheckInRow = {
  id: string;
  organization_id: string;
  contact_id: string | null;
  field_task_assignment_id: string | null;
  raw_message_id: string | null;
  check_in_type: VolunteerCheckInType;
  matched_status: VolunteerCheckInMatchedStatus;
  created_at: string | Date;
};

export type FieldTaskReportRow = {
  id: string;
  organization_id: string;
  field_task_assignment_id: string;
  raw_message_id: string | null;
  activity_report_id: string | null;
  status: FieldTaskReport["status"];
  created_at: string | Date;
  updated_at: string | Date;
};

export type FieldTaskItemRow = {
  task: FieldTaskRow;
  assignment: FieldTaskAssignmentRow;
  contact: ContactRow;
  report: FieldTaskReportRow | null;
  latest_check_in: VolunteerCheckInRow | null;
};

export function mapFieldTaskRow(row: FieldTaskRow): FieldTask {
  return {
    id: row.id,
    organizationId: row.organization_id,
    title: row.title,
    description: row.description,
    locationLabel: row.location_label,
    scheduledStartAt: timestampString(row.scheduled_start_at),
    scheduledEndAt: timestampString(row.scheduled_end_at),
    status: row.status,
    priority: row.priority,
    createdBy: row.created_by,
    createdAt: timestampString(row.created_at) ?? "",
    updatedAt: timestampString(row.updated_at) ?? ""
  };
}

export function mapFieldTaskAssignmentRow(
  row: FieldTaskAssignmentRow
): FieldTaskAssignment {
  return {
    id: row.id,
    organizationId: row.organization_id,
    fieldTaskId: row.field_task_id,
    contactId: row.contact_id,
    status: row.status,
    assignmentMessage: row.assignment_message,
    assignedAt: timestampString(row.assigned_at),
    deliveredAt: timestampString(row.delivered_at),
    lastWhatsappMessageId: row.last_whatsapp_message_id,
    createdAt: timestampString(row.created_at) ?? "",
    updatedAt: timestampString(row.updated_at) ?? ""
  };
}

export function mapVolunteerCheckInRow(row: VolunteerCheckInRow): VolunteerCheckIn {
  return {
    id: row.id,
    organizationId: row.organization_id,
    contactId: row.contact_id,
    fieldTaskAssignmentId: row.field_task_assignment_id,
    rawMessageId: row.raw_message_id,
    checkInType: row.check_in_type,
    matchedStatus: row.matched_status,
    createdAt: timestampString(row.created_at) ?? ""
  };
}

export function mapFieldTaskReportRow(row: FieldTaskReportRow): FieldTaskReport {
  return {
    id: row.id,
    organizationId: row.organization_id,
    fieldTaskAssignmentId: row.field_task_assignment_id,
    rawMessageId: row.raw_message_id,
    activityReportId: row.activity_report_id,
    status: row.status,
    createdAt: timestampString(row.created_at) ?? "",
    updatedAt: timestampString(row.updated_at) ?? ""
  };
}

export function mapFieldTaskItemRow(row: FieldTaskItemRow): FieldTaskListItem {
  return {
    task: mapFieldTaskRow(row.task),
    assignment: mapFieldTaskAssignmentRow(row.assignment),
    contact: mapContactRow(row.contact),
    report: row.report ? mapFieldTaskReportRow(row.report) : null,
    latestCheckIn: row.latest_check_in
      ? mapVolunteerCheckInRow(row.latest_check_in)
      : null
  };
}

function timestampString(value: string | Date | null) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}
