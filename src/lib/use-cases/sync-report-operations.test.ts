import { describe, expect, it } from "vitest";

import { syncReportOperations } from "@/lib/use-cases/sync-report-operations";
import type { ActivityReport } from "@/lib/domain/types";

describe("syncReportOperations", () => {
  it("syncs missing field questions and follow up tasks for a report", async () => {
    const calls: unknown[] = [];

    await syncReportOperations(
      {
        ...baseReport,
        missing_required_fields: ["location"],
        follow_ups: [
          {
            description: "Llamar a familias pendientes",
            quantity: 3,
            sensitive: false
          }
        ]
      },
      {
        repository: {
          syncMissingFieldQuestions: async (input) => {
            calls.push(input);
            return [];
          },
          syncFollowUpTasks: async (input) => {
            calls.push(input);
            return [];
          }
        }
      }
    );

    expect(calls[0]).toMatchObject({
      questions: [
        {
          field: "location",
          questionText: "En que sede, barrio o lugar fue?"
        }
      ]
    });
    expect(calls[1]).toMatchObject({
      tasks: [
        {
          sourceKey: "follow-up:0:llamar-a-familias-pendientes"
        }
      ]
    });
  });
});

const baseReport: ActivityReport = {
  id: "report_1",
  organizationId: "org_demo",
  rawMessageId: "raw_1",
  status: "incomplete",
  is_activity_report: true,
  confidence: 0.7,
  date: null,
  location: null,
  program: null,
  activity_type: null,
  people_reached: null,
  families_reached: null,
  volunteers_count: null,
  items_delivered: [],
  missing_items: [],
  follow_ups: [],
  next_action: null,
  notes: null,
  sensitive_data_detected: false,
  missing_required_fields: [],
  validatedAt: null,
  validatedBy: null
};
