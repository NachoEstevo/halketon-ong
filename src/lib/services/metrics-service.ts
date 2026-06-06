import type { ActivityReport } from "@/lib/domain/types";

export interface DashboardMetrics {
  activitiesRegistered: number;
  peopleReached: number;
  familiesReached: number;
  followUpsOpen: number;
  incompleteReports: number;
  sourceCount: number;
}

export function computeMetricsFromReports(
  reports: ActivityReport[],
  options: { followUpsOpen?: number } = {}
): DashboardMetrics {
  const validated = reports.filter((report) => report.status === "validated");

  return {
    activitiesRegistered: validated.length,
    peopleReached: validated.reduce(
      (sum, report) => sum + (report.people_reached ?? 0),
      0
    ),
    familiesReached: validated.reduce(
      (sum, report) => sum + (report.families_reached ?? 0),
      0
    ),
    followUpsOpen:
      options.followUpsOpen ??
      validated.reduce(
        (sum, report) =>
          sum +
          report.follow_ups.reduce(
            (followUpSum, followUp) => followUpSum + (followUp.quantity ?? 1),
            0
          ),
        0
      ),
    incompleteReports: reports.filter((report) =>
      ["incomplete", "insufficient"].includes(report.status)
    ).length,
    sourceCount: validated.length
  };
}
