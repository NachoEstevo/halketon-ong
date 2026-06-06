import type { ReportStatus } from "@/lib/domain/types";
import { createDatabaseClient, type DatabaseClient } from "@/lib/database/client";
import {
  mapActivityReportRow,
  mapRawMessageRow,
  toActivityReportInsert,
  toRawMessageInsert,
  type ActivityReportRow,
  type CreateActivityReportInput,
  type RawMessageRow
} from "@/lib/persistence/reports-mappers";
import { buildReportUpdate } from "@/lib/persistence/report-update-sql";

export {
  mapActivityReportRow,
  mapRawMessageRow,
  toActivityReportInsert,
  toRawMessageInsert
} from "@/lib/persistence/reports-mappers";

const schema = "paisanos";

export interface ListReportsParams {
  organizationId: string;
  status?: ReportStatus;
  limit?: number;
}

export interface MonthlyMetrics {
  activitiesRegistered: number;
  peopleReached: number;
  familiesReached: number;
  followUpsOpen: number;
  incompleteReports: number;
}

export interface ReportDetail {
  report: ReturnType<typeof mapActivityReportRow>;
  rawMessage: ReturnType<typeof mapRawMessageRow> | null;
}

export interface RawMessageWithReport {
  rawMessage: ReturnType<typeof mapRawMessageRow>;
  report: ReturnType<typeof mapActivityReportRow> | null;
}

export type ReportStatusCounts = Record<ReportStatus, number>;

type ActivityReportUpdate = Partial<ReturnType<typeof toActivityReportInsert>> & {
  status?: ReportStatus;
  validated_at?: string | null;
  validated_by?: string | null;
};

type ReportDetailRow = ActivityReportRow & {
  raw_message: RawMessageRow | null;
};

type RawMessageWithReportRow = RawMessageRow & {
  activity_report: ActivityReportRow | null;
};

type CountRow = { count: string | number };

function requireRow<T>(rows: T[], context: string): T {
  const [row] = rows;

  if (!row) {
    throw new Error(`${context}: Postgres returned no rows.`);
  }

  return row;
}

function monthBounds(month: string) {
  const [year, oneBasedMonth] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, oneBasedMonth - 1, 1));
  const end = new Date(Date.UTC(year, oneBasedMonth, 1));

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10)
  };
}

export function createReportsRepository(
  client: DatabaseClient = createDatabaseClient()
) {
  return {
    async createRawMessage(message: Parameters<typeof toRawMessageInsert>[0]) {
      const insert = toRawMessageInsert(message);
      const rows = await client.query<RawMessageRow>(
        `insert into ${schema}.raw_messages (
          organization_id, provider, provider_message_id, sender_phone,
          sender_external_id, message_type, text, media_id, media_url,
          raw_payload, received_at, processing_status
        ) values (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::timestamptz, $12
        )
        on conflict (provider, provider_message_id)
        where provider_message_id is not null
        do update set updated_at = now()
        returning *`,
        [
          insert.organization_id,
          insert.provider,
          insert.provider_message_id,
          insert.sender_phone,
          insert.sender_external_id,
          insert.message_type,
          insert.text,
          insert.media_id,
          insert.media_url,
          JSON.stringify(insert.raw_payload),
          insert.received_at,
          insert.processing_status
        ]
      );

      return mapRawMessageRow(requireRow(rows, "create raw message"));
    },

    async createActivityReport(input: CreateActivityReportInput) {
      const insert = toActivityReportInsert(input);
      const rows = await client.query<ActivityReportRow>(
        `insert into ${schema}.activity_reports (
          organization_id, raw_message_id, status, confidence, date, location,
          program, activity_type, people_reached, families_reached,
          volunteers_count, items_delivered, missing_items, follow_ups,
          next_action, notes, sensitive_data_detected, missing_required_fields
        ) values (
          $1, $2::uuid, $3, $4::numeric, $5::date, $6, $7, $8, $9, $10, $11,
          $12::jsonb, $13::jsonb, $14::jsonb, $15, $16, $17, $18::text[]
        ) returning *`,
        [
          insert.organization_id,
          insert.raw_message_id,
          insert.status,
          insert.confidence,
          insert.date,
          insert.location,
          insert.program,
          insert.activity_type,
          insert.people_reached,
          insert.families_reached,
          insert.volunteers_count,
          JSON.stringify(insert.items_delivered),
          JSON.stringify(insert.missing_items),
          JSON.stringify(insert.follow_ups),
          insert.next_action,
          insert.notes,
          insert.sensitive_data_detected,
          insert.missing_required_fields
        ]
      );

      return mapActivityReportRow(requireRow(rows, "create activity report"));
    },

    async updateRawMessageProcessing(
      rawMessageId: string,
      update: {
        transcription?: string;
        processingStatus: RawMessageRow["processing_status"];
        processingError?: string;
      }
    ) {
      const rows = await client.query<RawMessageRow>(
        `update ${schema}.raw_messages
          set transcription = coalesce($1, transcription),
              processing_status = $2,
              processing_error = $3,
              updated_at = now()
          where id = $4::uuid
          returning *`,
        [
          update.transcription ?? null,
          update.processingStatus,
          update.processingError ?? null,
          rawMessageId
        ]
      );

      return mapRawMessageRow(requireRow(rows, "update raw message"));
    },

    async updateActivityReport(
      reportId: string,
      updates: ActivityReportUpdate
    ) {
      const { assignments, params } = buildReportUpdate(updates);

      if (assignments.length === 0) {
        return this.getActivityReportDetail(reportId).then((detail) => detail.report);
      }

      params.push(reportId);
      const rows = await client.query<ActivityReportRow>(
        `update ${schema}.activity_reports
          set ${assignments.join(", ")}, updated_at = now()
          where id = $${params.length}::uuid
          returning *`,
        params
      );

      return mapActivityReportRow(requireRow(rows, "update activity report"));
    },

    async listActivityReports(params: ListReportsParams) {
      const values: unknown[] = [params.organizationId, params.limit ?? 50];
      const statusFilter = params.status
        ? `and status = $${values.push(params.status)}`
        : "";
      const rows = await client.query<ActivityReportRow>(
        `select *
          from ${schema}.activity_reports
          where organization_id = $1
          ${statusFilter}
          order by created_at desc
          limit $2`,
        values
      );

      return rows.map(mapActivityReportRow);
    },

    async countReportsByStatus(
      organizationId: string
    ): Promise<ReportStatusCounts> {
      const rows = await client.query<{ status: ReportStatus; count: string | number }>(
        `select status, count(*) as count
          from ${schema}.activity_reports
          where organization_id = $1
          group by status`,
        [organizationId]
      );
      const counts = emptyReportStatusCounts();

      for (const row of rows) {
        counts[row.status] = Number(row.count);
      }

      return counts;
    },

    async listRecentProcessingFailures(organizationId: string, limit = 5) {
      const rows = await client.query<RawMessageRow>(
        `select *
          from ${schema}.raw_messages
          where organization_id = $1
            and processing_status = 'failed'
          order by updated_at desc
          limit $2`,
        [organizationId, limit]
      );

      return rows.map(mapRawMessageRow);
    },

    async getActivityReportDetail(reportId: string): Promise<ReportDetail> {
      const rows = await client.query<ReportDetailRow>(
        `select ar.*, to_jsonb(rm.*) as raw_message
          from ${schema}.activity_reports ar
          left join ${schema}.raw_messages rm on rm.id = ar.raw_message_id
          where ar.id = $1::uuid`,
        [reportId]
      );
      const row = requireRow(rows, "get activity report detail");
      const { raw_message: rawMessage, ...reportRow } = row;

      return {
        report: mapActivityReportRow(reportRow),
        rawMessage: rawMessage ? mapRawMessageRow(rawMessage) : null
      };
    },

    async findActivityReportByRawMessage(rawMessageId: string) {
      const rows = await client.query<ActivityReportRow>(
        `select *
          from ${schema}.activity_reports
          where raw_message_id = $1::uuid
          limit 1`,
        [rawMessageId]
      );

      return rows[0] ? mapActivityReportRow(rows[0]) : null;
    },

    async findLatestRawMessageWithReport(
      organizationId: string,
      since?: string
    ): Promise<RawMessageWithReport | null> {
      const sinceFilter = since ? "and rm.received_at >= $2::timestamptz" : "";
      const rows = await client.query<RawMessageWithReportRow>(
        `select rm.*, to_jsonb(ar.*) as activity_report
          from ${schema}.raw_messages rm
          left join ${schema}.activity_reports ar on ar.raw_message_id = rm.id
          where rm.organization_id = $1
          ${sinceFilter}
          order by rm.received_at desc
          limit 1`,
        since ? [organizationId, since] : [organizationId]
      );
      const row = rows[0];
      if (!row) return null;
      const { activity_report: reportRow, ...rawRow } = row;
      return {
        rawMessage: mapRawMessageRow(rawRow),
        report: reportRow ? mapActivityReportRow(reportRow) : null
      };
    },

    async computeMonthlyMetrics(
      organizationId: string,
      month: string
    ): Promise<MonthlyMetrics> {
      const bounds = monthBounds(month);
      const reports = await listValidatedReports(client, organizationId, bounds);
      const incompleteReports = await countIncompleteReports(
        client,
        organizationId
      );

      return {
        activitiesRegistered: reports.length,
        peopleReached: reports.reduce(
          (sum, report) => sum + (report.people_reached ?? 0),
          0
        ),
        familiesReached: reports.reduce(
          (sum, report) => sum + (report.families_reached ?? 0),
          0
        ),
        followUpsOpen: reports.reduce(
          (sum, report) =>
            sum +
            report.follow_ups.reduce(
              (followUpSum, followUp) =>
                followUpSum + (followUp.quantity ?? 1),
              0
            ),
          0
        ),
        incompleteReports
      };
    }
  };
}

function emptyReportStatusCounts(): ReportStatusCounts {
  return {
    pending_validation: 0,
    incomplete: 0,
    validated: 0,
    discarded: 0,
    duplicate: 0,
    insufficient: 0
  };
}

async function listValidatedReports(
  client: DatabaseClient,
  organizationId: string,
  bounds: { start: string; end: string }
) {
  const rows = await client.query<ActivityReportRow>(
    `select *
      from ${schema}.activity_reports
      where organization_id = $1
        and status = 'validated'
        and date >= $2::date
        and date < $3::date`,
    [organizationId, bounds.start, bounds.end]
  );

  return rows;
}

async function countIncompleteReports(
  client: DatabaseClient,
  organizationId: string
) {
  const rows = await client.query<CountRow>(
    `select count(*) as count
      from ${schema}.activity_reports
      where organization_id = $1
        and status = any($2::text[])`,
    [organizationId, ["incomplete", "insufficient"]]
  );

  return Number(requireRow(rows, "compute incomplete reports").count);
}
