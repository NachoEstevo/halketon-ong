import { describe, expect, it } from "vitest";

import {
  buildFollowUpTaskDrafts,
  buildMissingFieldQuestionDrafts,
  firstClarificationQuestion
} from "@/lib/services/report-operations";
import type { ActivityReport } from "@/lib/domain/types";

describe("report operations", () => {
  it("builds one question per unique missing required field", () => {
    expect(
      buildMissingFieldQuestionDrafts({
        missing_required_fields: ["location", "people_reached", "location"]
      })
    ).toEqual([
      {
        field: "location",
        questionText: "En que sede, barrio o lugar fue?"
      },
      {
        field: "people_reached",
        questionText: "Cuantas personas participaron aproximadamente?"
      }
    ]);
  });

  it("builds operational tasks from follow ups, missing items, and next action", () => {
    const drafts = buildFollowUpTaskDrafts({
      follow_ups: [
        {
          description: "Volver a contactar a dos familias",
          quantity: 2,
          sensitive: false
        }
      ],
      missing_items: [
        {
          item: "kits de alimentos",
          quantity: 6,
          estimated: false
        }
      ],
      next_action: "Coordinar visita el martes"
    });

    expect(drafts).toHaveLength(3);
    expect(drafts.map((draft) => draft.sourceKey)).toEqual([
      "follow-up:0:volver-a-contactar-a-dos-familias",
      "missing-item:0:kits-de-alimentos",
      "next-action:0:coordinar-visita-el-martes"
    ]);
  });

  it("chooses the first missing field question for clarification", () => {
    expect(
      firstClarificationQuestion({
        ...baseReport,
        missing_required_fields: ["families_reached"]
      })
    ).toBe("Cuantas familias alcanzaron aproximadamente?");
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
