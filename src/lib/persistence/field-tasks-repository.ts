import "server-only";

import type {
  FieldTask,
  FieldTaskAssignment,
  VolunteerCheckInMatchedStatus,
  VolunteerCheckInType
} from "@/lib/domain/types";
import { createDatabaseClient, type DatabaseClient } from "@/lib/database/client";
import {
  mapFieldTaskAssignmentRow,
  mapFieldTaskItemRow,
  mapFieldTaskReportRow,
  mapFieldTaskRow,
  mapVolunteerCheckInRow,
  type FieldTaskAssignmentRow,
  type FieldTaskItemRow,
  type FieldTaskReportRow,
  type FieldTaskRow,
  type VolunteerCheckInRow
} from "@/lib/persistence/field-tasks-mappers";

const schema = "paisanos";

export {
  mapFieldTaskAssignmentRow,
  mapFieldTaskReportRow,
  mapFieldTaskRow,
  mapVolunteerCheckInRow
} from "@/lib/persistence/field-tasks-mappers";

interface CreateFieldTaskInput {
  organizationId: string;
  title: string;
  description?: string | null;
  locationLabel?: string | null;
  scheduledStartAt?: string | null;
  scheduledEndAt?: string | null;
  priority?: FieldTask["priority"];
  createdBy?: string | null;
  contactId: string;
  assignmentMessage: string;
}

function requireRow<T>(rows: T[], context: string): T {
  const [row] = rows;

  if (!row) {
    throw new Error(`${context}: Postgres returned no rows.`);
  }

  return row;
}

export function createFieldTasksRepository(
  client: DatabaseClient = createDatabaseClient()
) {
  return {
    async createFieldTaskWithAssignment(input: CreateFieldTaskInput) {
      const taskRows = await client.query<FieldTaskRow>(
        `insert into ${schema}.field_tasks (
          organization_id, title, description, location_label,
          scheduled_start_at, scheduled_end_at, status, priority, created_by
        ) values ($1, $2, $3, $4, $5::timestamptz, $6::timestamptz,
          'awaiting_check_in', $7, $8)
        returning *`,
        [
          input.organizationId,
          input.title.trim(),
          input.description ?? null,
          input.locationLabel ?? null,
          input.scheduledStartAt ?? null,
          input.scheduledEndAt ?? null,
          input.priority ?? "normal",
          input.createdBy ?? null
        ]
      );
      const task = mapFieldTaskRow(requireRow(taskRows, "create field task"));
      const assignmentRows = await client.query<FieldTaskAssignmentRow>(
        `insert into ${schema}.field_task_assignments (
          organization_id, field_task_id, contact_id, status, assignment_message
        ) values ($1, $2::uuid, $3::uuid, 'pending_check_in', $4)
        returning *`,
        [input.organizationId, task.id, input.contactId, input.assignmentMessage]
      );

      return {
        task,
        assignment: mapFieldTaskAssignmentRow(
          requireRow(assignmentRows, "create field task assignment")
        )
      };
    },

    async listFieldTaskItems(organizationId: string, limit = 100) {
      const rows = await client.query<FieldTaskItemRow>(
        fieldTaskItemSelect(
          `where ft.organization_id = $1
          order by ft.created_at desc
          limit $2`
        ),
        [organizationId, limit]
      );

      return rows.map(mapFieldTaskItemRow);
    },

    async getFieldTaskItem(fieldTaskId: string) {
      const rows = await client.query<FieldTaskItemRow>(
        fieldTaskItemSelect(`where ft.id = $1::uuid`),
        [fieldTaskId]
      );

      return mapFieldTaskItemRow(requireRow(rows, "get field task item"));
    },

    async findPendingAssignmentsForContact(organizationId: string, contactId: string) {
      const rows = await client.query<FieldTaskItemRow>(
        fieldTaskItemSelect(
          `where ft.organization_id = $1
            and fta.contact_id = $2::uuid
            and fta.status = 'pending_check_in'
            and ft.status = 'awaiting_check_in'
          order by ft.scheduled_start_at asc nulls last, ft.created_at asc`
        ),
        [organizationId, contactId]
      );

      return rows.map(mapFieldTaskItemRow);
    },

    async findActiveAssignmentForContact(organizationId: string, contactId: string) {
      const rows = await client.query<FieldTaskItemRow>(
        fieldTaskItemSelect(
          `where ft.organization_id = $1
            and fta.contact_id = $2::uuid
            and fta.status in ('assignment_sent', 'in_progress')
            and ft.status in ('assigned', 'reporting')
          order by fta.assigned_at desc nulls last, ft.updated_at desc
          limit 1`
        ),
        [organizationId, contactId]
      );

      return rows[0] ? mapFieldTaskItemRow(rows[0]) : null;
    },

    async recordCheckIn(input: {
      organizationId: string;
      contactId: string | null;
      assignmentId: string | null;
      rawMessageId: string | null;
      checkInType: VolunteerCheckInType;
      matchedStatus: VolunteerCheckInMatchedStatus;
    }) {
      const rows = await client.query<VolunteerCheckInRow>(
        `insert into ${schema}.volunteer_check_ins (
          organization_id, contact_id, field_task_assignment_id,
          raw_message_id, check_in_type, matched_status
        ) values ($1, $2::uuid, $3::uuid, $4::uuid, $5, $6)
        returning *`,
        [
          input.organizationId,
          input.contactId,
          input.assignmentId,
          input.rawMessageId,
          input.checkInType,
          input.matchedStatus
        ]
      );

      if (input.assignmentId && input.matchedStatus === "matched") {
        await this.updateAssignmentStatus(input.assignmentId, "checked_in");
      }

      return mapVolunteerCheckInRow(requireRow(rows, "record volunteer check-in"));
    },

    async markAssignmentSent(input: {
      assignmentId: string;
      assignmentMessage: string;
      whatsappMessageId?: string | null;
    }) {
      const rows = await client.query<FieldTaskAssignmentRow>(
        `update ${schema}.field_task_assignments
          set status = 'assignment_sent',
              assignment_message = $2,
              assigned_at = now(),
              last_whatsapp_message_id = $3,
              updated_at = now()
          where id = $1::uuid
          returning *`,
        [input.assignmentId, input.assignmentMessage, input.whatsappMessageId ?? null]
      );
      const assignment = mapFieldTaskAssignmentRow(
        requireRow(rows, "mark assignment sent")
      );
      await this.updateTaskStatus(assignment.fieldTaskId, "assigned");
      await writeAuditEvent(client, {
        organizationId: assignment.organizationId,
        action: "field_task.assignment_sent",
        entityType: "field_task_assignment",
        entityId: assignment.id,
        afterData: {
          status: assignment.status,
          fieldTaskId: assignment.fieldTaskId,
          lastWhatsappMessageId: assignment.lastWhatsappMessageId
        }
      });
      return assignment;
    },

    async linkReportToAssignment(input: {
      organizationId: string;
      assignmentId: string;
      rawMessageId: string;
      activityReportId: string;
    }) {
      const rows = await client.query<FieldTaskReportRow>(
        `insert into ${schema}.field_task_reports (
          organization_id, field_task_assignment_id, raw_message_id,
          activity_report_id, status
        ) values ($1, $2::uuid, $3::uuid, $4::uuid, 'needs_validation')
        returning *`,
        [
          input.organizationId,
          input.assignmentId,
          input.rawMessageId,
          input.activityReportId
        ]
      );
      const report = mapFieldTaskReportRow(requireRow(rows, "link field report"));
      await this.updateAssignmentStatus(input.assignmentId, "reported");
      return report;
    },

    async updateAssignmentStatus(
      assignmentId: string,
      status: FieldTaskAssignment["status"]
    ) {
      const rows = await client.query<FieldTaskAssignmentRow>(
        `update ${schema}.field_task_assignments
          set status = $2, updated_at = now()
          where id = $1::uuid
          returning *`,
        [assignmentId, status]
      );
      const assignment = mapFieldTaskAssignmentRow(
        requireRow(rows, "update assignment status")
      );
      const taskStatus = fieldTaskStatusForAssignment(status);
      if (taskStatus) {
        await this.updateTaskStatus(assignment.fieldTaskId, taskStatus);
      }
      await writeAuditEvent(client, {
        organizationId: assignment.organizationId,
        action: "field_task.assignment_status_update",
        entityType: "field_task_assignment",
        entityId: assignment.id,
        afterData: {
          status: assignment.status,
          fieldTaskId: assignment.fieldTaskId
        }
      });
      return assignment;
    },

    async updateTaskStatus(fieldTaskId: string, status: FieldTask["status"]) {
      const rows = await client.query<FieldTaskRow>(
        `update ${schema}.field_tasks
          set status = $2, updated_at = now()
          where id = $1::uuid
          returning *`,
        [fieldTaskId, status]
      );
      return mapFieldTaskRow(requireRow(rows, "update field task status"));
    }
  };
}

async function writeAuditEvent(
  client: DatabaseClient,
  input: {
    organizationId: string;
    action: string;
    entityType: string;
    entityId: string;
    afterData: Record<string, unknown>;
  }
) {
  await client.query(
    `insert into ${schema}.audit_events (
      organization_id, actor_user_id, action, entity_type, entity_id,
      after_data
    ) values ($1, null, $2, $3, $4::uuid, $5::jsonb)`,
    [
      input.organizationId,
      input.action,
      input.entityType,
      input.entityId,
      JSON.stringify(input.afterData)
    ]
  );
}

function fieldTaskItemSelect(whereClause: string) {
  return `select
      to_jsonb(ft.*) as task,
      to_jsonb(fta.*) as assignment,
      to_jsonb(c.*) as contact,
      to_jsonb(ftr.*) as report,
      to_jsonb(vci.*) as latest_check_in
    from ${schema}.field_tasks ft
    join ${schema}.field_task_assignments fta on fta.field_task_id = ft.id
    join ${schema}.contacts c on c.id = fta.contact_id
    left join lateral (
      select *
      from ${schema}.field_task_reports ftr
      where ftr.field_task_assignment_id = fta.id
      order by ftr.created_at desc
      limit 1
    ) ftr on true
    left join lateral (
      select *
      from ${schema}.volunteer_check_ins vci
      where vci.field_task_assignment_id = fta.id
      order by vci.created_at desc
      limit 1
    ) vci on true
    ${whereClause}`;
}

function fieldTaskStatusForAssignment(
  status: FieldTaskAssignment["status"]
): FieldTask["status"] | null {
  if (status === "checked_in") return "checked_in";
  if (status === "assignment_sent" || status === "in_progress") return "assigned";
  if (status === "reported") return "reported";
  if (status === "needs_review") return "needs_review";
  if (status === "closed") return "closed";
  if (status === "cancelled") return "cancelled";
  return null;
}
