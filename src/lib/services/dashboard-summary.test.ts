import { describe, expect, it } from "vitest";

import { buildDashboardSummary } from "@/lib/services/dashboard-summary";

describe("buildDashboardSummary", () => {
  it("builds coordinator summary from persisted counts", () => {
    expect(
      buildDashboardSummary({
        reportStatusCounts: {
          pending_validation: 3,
          incomplete: 2,
          insufficient: 1,
          validated: 8,
          discarded: 0,
          duplicate: 1
        },
        openTasks: 5,
        pendingQuestions: 4,
        processingFailures: 2,
        monthlyMetrics: {
          activitiesRegistered: 8,
          peopleReached: 220,
          familiesReached: 40,
          followUpsOpen: 5,
          incompleteReports: 3
        }
      })
    ).toMatchObject({
      needsReview: 6,
      openTasks: 5,
      pendingQuestions: 4,
      processingFailures: 2,
      validatedThisMonth: 8
    });
  });
});
