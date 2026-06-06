import { describe, expect, it } from "vitest";

import { computeMetricsFromReports } from "./metrics-service";
import type { ActivityReport } from "@/lib/domain/types";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("metrics service", () => {
  it("computes impact from validated reports only", () => {
    const metrics = computeMetricsFromReports([
      makeReport("validated", sampleMessages[0].expectedExtraction),
      makeReport("incomplete", sampleMessages[1].expectedExtraction),
      makeReport("validated", sampleMessages[2].expectedExtraction)
    ]);

    expect(metrics.activitiesRegistered).toBe(2);
    expect(metrics.peopleReached).toBe(34);
    expect(metrics.familiesReached).toBe(12);
    expect(metrics.incompleteReports).toBe(1);
    expect(metrics.followUpsOpen).toBe(7);
  });

  it("uses persisted open follow up task count when provided", () => {
    const metrics = computeMetricsFromReports(
      [makeReport("validated", sampleMessages[0].expectedExtraction)],
      { followUpsOpen: 2 }
    );

    expect(metrics.followUpsOpen).toBe(2);
  });
});

function makeReport(
  status: ActivityReport["status"],
  extraction: Omit<
    ActivityReport,
    "id" | "organizationId" | "rawMessageId" | "status" | "validatedAt" | "validatedBy"
  >
): ActivityReport {
  return {
    id: crypto.randomUUID(),
    organizationId: "org_demo",
    rawMessageId: crypto.randomUUID(),
    status,
    validatedAt: status === "validated" ? "2026-06-06T00:00:00.000Z" : null,
    validatedBy: status === "validated" ? crypto.randomUUID() : null,
    ...extraction
  };
}
