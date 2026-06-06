import { describe, expect, it } from "vitest";

import { validateReport } from "./validate-report";

describe("validateReport", () => {
  it("marks a report validated with explicit edits and validator", async () => {
    const updates: unknown[] = [];
    const syncedReports: string[] = [];

    const report = await validateReport(
      {
        reportId: "report_1",
        validatedBy: "00000000-0000-0000-0000-000000000001",
        edits: {
          location: "San Martin",
          people_reached: 34
        }
      },
      {
        repository: {
          updateActivityReport: async (_reportId, update) => {
            updates.push(update);
            return {
              id: "report_1",
              organizationId: "org_demo",
              rawMessageId: "raw_1",
              status: "validated",
              is_activity_report: true,
              confidence: 0.9,
              date: "2026-06-05",
              location: "San Martin",
              program: null,
              activity_type: "jornada",
              people_reached: 34,
              families_reached: null,
              volunteers_count: null,
              items_delivered: [],
              missing_items: [],
              follow_ups: [],
              next_action: null,
              notes: null,
              sensitive_data_detected: false,
              missing_required_fields: [],
              validatedAt: "2026-06-06T00:00:00.000Z",
              validatedBy: "00000000-0000-0000-0000-000000000001"
            };
          }
        },
        syncReportOperations: async (syncedReport) => {
          syncedReports.push(syncedReport.id);
        },
        now: () => new Date("2026-06-06T00:00:00.000Z")
      }
    );

    expect(report.status).toBe("validated");
    expect(updates[0]).toMatchObject({
      status: "validated",
      location: "San Martin",
      people_reached: 34,
      validated_by: "00000000-0000-0000-0000-000000000001",
      validated_at: "2026-06-06T00:00:00.000Z"
    });
    expect(syncedReports).toEqual(["report_1"]);
  });
});
