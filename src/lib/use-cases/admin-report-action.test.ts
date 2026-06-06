import { describe, expect, it } from "vitest";

import { applyAdminReportAction } from "@/lib/use-cases/admin-report-action";
import type { ActivityReport, RawMessage } from "@/lib/domain/types";

describe("applyAdminReportAction", () => {
  it("discards a report and cancels open operational work", async () => {
    const calls: string[] = [];

    const result = await applyAdminReportAction(
      {
        reportId: "report_1",
        action: "discard"
      },
      {
        reportsRepository: {
          getActivityReportDetail: async () => ({ report, rawMessage }),
          updateActivityReport: async (_reportId, updates) => {
            calls.push(`status:${updates.status}`);
            return { ...report, status: "discarded" };
          }
        },
        operationsRepository: {
          cancelOpenFollowUpTasks: async () => {
            calls.push("cancel-tasks");
            return [];
          },
          dismissPendingQuestions: async () => {
            calls.push("dismiss-questions");
            return [];
          }
        }
      }
    );

    expect(result.report.status).toBe("discarded");
    expect(calls).toEqual([
      "status:discarded",
      "cancel-tasks",
      "dismiss-questions"
    ]);
  });

  it("requests clarification through WhatsApp when the raw message has a phone", async () => {
    const sentMessages: string[] = [];

    const result = await applyAdminReportAction(
      {
        reportId: "report_1",
        action: "request_clarification"
      },
      {
        reportsRepository: {
          getActivityReportDetail: async () => ({
            report: {
              ...report,
              missing_required_fields: ["location"]
            },
            rawMessage
          }),
          updateActivityReport: async (_reportId, updates) => ({
            ...report,
            status: "incomplete",
            next_action: String(updates.next_action)
          })
        },
        operationsRepository: {
          cancelOpenFollowUpTasks: async () => [],
          dismissPendingQuestions: async () => []
        },
        syncReportOperations: async () => undefined,
        sendClarification: async ({ body }) => {
          sentMessages.push(body);
        }
      }
    );

    expect(result.clarificationSent).toBe(true);
    expect(sentMessages).toEqual(["En que sede, barrio o lugar fue?"]);
  });
});

const report: ActivityReport = {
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

const rawMessage: RawMessage = {
  id: "raw_1",
  organizationId: "org_demo",
  contactId: null,
  provider: "kapso",
  providerMessageId: "wamid_1",
  senderPhone: "5491111111111",
  senderExternalId: null,
  messageType: "text",
  text: "Parte incompleto",
  transcription: null,
  mediaUrl: null,
  receivedAt: "2026-06-06T00:00:00.000Z",
  processingStatus: "processed",
  processingError: null
};
