import { describe, expect, it } from "vitest";

import { sampleMessages } from "./sample-messages";

describe("sample activity messages", () => {
  it("covers the five required extraction scenarios", () => {
    expect(sampleMessages).toHaveLength(5);
    expect(sampleMessages.map((message) => message.scenario)).toEqual([
      "food_distribution",
      "education_workshop",
      "sensitive_health_follow_up",
      "insufficient_report",
      "estimated_quantities"
    ]);
  });

  it("keeps expected missing fields explicit instead of invented", () => {
    const insufficient = sampleMessages.find(
      (message) => message.scenario === "insufficient_report"
    );

    expect(insufficient?.expectedExtraction.is_activity_report).toBe(false);
    expect(insufficient?.expectedExtraction.people_reached).toBeNull();
    expect(insufficient?.expectedExtraction.missing_required_fields).toContain(
      "people_reached"
    );
  });

  it("marks estimated and sensitive examples", () => {
    const sensitive = sampleMessages.find(
      (message) => message.scenario === "sensitive_health_follow_up"
    );
    const estimated = sampleMessages.find(
      (message) => message.scenario === "estimated_quantities"
    );

    expect(sensitive?.expectedExtraction.sensitive_data_detected).toBe(true);
    expect(estimated?.expectedExtraction.items_delivered[0]?.estimated).toBe(
      true
    );
  });
});
