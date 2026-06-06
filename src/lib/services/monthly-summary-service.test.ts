import { describe, expect, it } from "vitest";

import { buildMonthlySummary } from "./monthly-summary-service";

describe("monthly summary service", () => {
  it("builds a concise summary with sources and incomplete count", () => {
    expect(
      buildMonthlySummary({
        monthLabel: "junio",
        activitiesRegistered: 18,
        peopleReached: 420,
        familiesReached: 12,
        followUpsOpen: 27,
        incompleteReports: 8,
        sourceCount: 18
      })
    ).toBe(
      "Durante junio se validaron 18 actividades basadas en 18 partes fuente. En total se alcanzaron 420 personas y 12 familias. Se detectaron 27 seguimientos pendientes. Hay 8 registros incompletos que requieren revision antes del reporte final."
    );
  });
});
