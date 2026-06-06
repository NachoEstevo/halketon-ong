import "server-only";

import type {
  ActivityReport,
  FollowUpTask,
  MissingFieldQuestion
} from "@/lib/domain/types";
import { createDatabaseClient, type DatabaseClient } from "@/lib/database/client";
import type {
  FollowUpTaskDraft,
  MissingFieldQuestionDraft
} from "@/lib/services/report-operations";

const schema = "paisanos";

type MissingFieldQuestionRow = {
  id: string;
  organization_id: string;
  activity_report_id: string;
  field: string;
  question_text: string;
  status: MissingFieldQuestion["status"];
  answer: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type FollowUpTaskRow = {
  id: string;
  organization_id: string;
  activity_report_id: string;
  source_key: string;
  title: string;
  description: string | null;
  status: FollowUpTask["status"];
  due_date: string | Date | null;
  owner_id: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

function requireRow<T>(rows: T[], context: string): T {
  const [row] = rows;

  if (!row) {
    throw new Error(`${context}: Postgres returned no rows.`);
  }

  return row;
}

export function createReportOperationsRepository(
  client: DatabaseClient = createDatabaseClient()
) {
  return {
    async syncMissingFieldQuestions({
      report,
      questions
    }: {
      report: ActivityReport;
      questions: MissingFieldQuestionDraft[];
    }) {
      const fields = questions.map((question) => question.field);

      await client.query(
        `update ${schema}.missing_field_questions
          set status = 'dismissed', updated_at = now()
          where activity_report_id = $1::uuid
            and status = 'pending'
            and not (field = any($2::text[]))`,
        [report.id, fields]
      );

      for (const question of questions) {
        await client.query(
          `insert into ${schema}.missing_field_questions (
            organization_id, activity_report_id, field, question_text, status
          ) values ($1, $2::uuid, $3, $4, 'pending')
          on conflict (activity_report_id, field) do update
          set question_text = excluded.question_text,
              status = case
                when ${schema}.missing_field_questions.status = 'answered'
                then ${schema}.missing_field_questions.status
                else 'pending'
              end,
              answer = case
                when ${schema}.missing_field_questions.status = 'answered'
                then ${schema}.missing_field_questions.answer
                else null
              end,
              updated_at = now()`,
          [
            report.organizationId,
            report.id,
            question.field,
            question.questionText
          ]
        );
      }

      return this.listMissingFieldQuestions(report.id);
    },

    async syncFollowUpTasks({
      report,
      tasks
    }: {
      report: ActivityReport;
      tasks: FollowUpTaskDraft[];
    }) {
      const sourceKeys = tasks.map((task) => task.sourceKey);

      await client.query(
        `update ${schema}.follow_up_tasks
          set status = 'cancelled', updated_at = now()
          where activity_report_id = $1::uuid
            and status = 'open'
            and source_key <> 'manual'
            and source_key not like 'legacy:%'
            and not (source_key = any($2::text[]))`,
        [report.id, sourceKeys]
      );

      for (const task of tasks) {
        await client.query(
          `insert into ${schema}.follow_up_tasks (
            organization_id, activity_report_id, source_key, title,
            description, status
          ) values ($1, $2::uuid, $3, $4, $5, 'open')
          on conflict (activity_report_id, source_key) do update
          set title = excluded.title,
              description = excluded.description,
              status = case
                when ${schema}.follow_up_tasks.status = 'closed'
                then ${schema}.follow_up_tasks.status
                else 'open'
              end,
              updated_at = now()`,
          [
            report.organizationId,
            report.id,
            task.sourceKey,
            task.title,
            task.description
          ]
        );
      }

      return this.listFollowUpTasks(report.id);
    },

    async listMissingFieldQuestions(reportId: string) {
      const rows = await client.query<MissingFieldQuestionRow>(
        `select *
          from ${schema}.missing_field_questions
          where activity_report_id = $1::uuid
          order by created_at asc`,
        [reportId]
      );

      return rows.map(mapMissingFieldQuestionRow);
    },

    async listFollowUpTasks(reportId: string) {
      const rows = await client.query<FollowUpTaskRow>(
        `select *
          from ${schema}.follow_up_tasks
          where activity_report_id = $1::uuid
          order by created_at asc`,
        [reportId]
      );

      return rows.map(mapFollowUpTaskRow);
    },

    async countOpenFollowUpTasks(organizationId: string) {
      const rows = await client.query<{ count: string | number }>(
        `select count(*) as count
          from ${schema}.follow_up_tasks
          where organization_id = $1
            and status = 'open'`,
        [organizationId]
      );

      return Number(requireRow(rows, "count open follow up tasks").count);
    },

    async countPendingMissingFieldQuestions(organizationId: string) {
      const rows = await client.query<{ count: string | number }>(
        `select count(*) as count
          from ${schema}.missing_field_questions
          where organization_id = $1
            and status = 'pending'`,
        [organizationId]
      );

      return Number(
        requireRow(rows, "count pending missing field questions").count
      );
    },

    async listOpenFollowUpTasksForOrganization(
      organizationId: string,
      limit = 8
    ) {
      const rows = await client.query<FollowUpTaskRow>(
        `select *
          from ${schema}.follow_up_tasks
          where organization_id = $1
            and status = 'open'
          order by created_at desc
          limit $2`,
        [organizationId, limit]
      );

      return rows.map(mapFollowUpTaskRow);
    },

    async listPendingQuestionsForOrganization(
      organizationId: string,
      limit = 8
    ) {
      const rows = await client.query<MissingFieldQuestionRow>(
        `select *
          from ${schema}.missing_field_questions
          where organization_id = $1
            and status = 'pending'
          order by created_at desc
          limit $2`,
        [organizationId, limit]
      );

      return rows.map(mapMissingFieldQuestionRow);
    },

    async cancelOpenFollowUpTasks(reportId: string) {
      const rows = await client.query<FollowUpTaskRow>(
        `update ${schema}.follow_up_tasks
          set status = 'cancelled', updated_at = now()
          where activity_report_id = $1::uuid
            and status = 'open'
          returning *`,
        [reportId]
      );

      return rows.map(mapFollowUpTaskRow);
    },

    async dismissPendingQuestions(reportId: string) {
      const rows = await client.query<MissingFieldQuestionRow>(
        `update ${schema}.missing_field_questions
          set status = 'dismissed', updated_at = now()
          where activity_report_id = $1::uuid
            and status = 'pending'
          returning *`,
        [reportId]
      );

      return rows.map(mapMissingFieldQuestionRow);
    },

    async closeFollowUpTask(taskId: string, actorUserId?: string | null) {
      const rows = await client.query<FollowUpTaskRow>(
        `update ${schema}.follow_up_tasks
          set status = 'closed', updated_at = now()
          where id = $1::uuid
          returning *`,
        [taskId]
      );
      const task = mapFollowUpTaskRow(requireRow(rows, "close follow up task"));

      await client.query(
        `insert into ${schema}.audit_events (
          organization_id, actor_user_id, action, entity_type, entity_id,
          after_data
        ) values ($1, $2, 'follow_up_task.close', 'follow_up_task', $3::uuid, $4::jsonb)`,
        [
          task.organizationId,
          actorUserId ?? null,
          task.id,
          JSON.stringify({ status: task.status })
        ]
      );

      return task;
    }
  };
}

function mapMissingFieldQuestionRow(
  row: MissingFieldQuestionRow
): MissingFieldQuestion {
  return {
    id: row.id,
    organizationId: row.organization_id,
    activityReportId: row.activity_report_id,
    field: row.field,
    questionText: row.question_text,
    status: row.status,
    answer: row.answer,
    createdAt: timestampString(row.created_at),
    updatedAt: timestampString(row.updated_at)
  };
}

function mapFollowUpTaskRow(row: FollowUpTaskRow): FollowUpTask {
  return {
    id: row.id,
    organizationId: row.organization_id,
    activityReportId: row.activity_report_id,
    sourceKey: row.source_key,
    title: row.title,
    description: row.description,
    status: row.status,
    dueDate: dateString(row.due_date),
    ownerId: row.owner_id,
    createdAt: timestampString(row.created_at),
    updatedAt: timestampString(row.updated_at)
  };
}

function dateString(value: string | Date | null) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function timestampString(value: string | Date) {
  return value instanceof Date ? value.toISOString() : value;
}
