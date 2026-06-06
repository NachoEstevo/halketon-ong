import { describe, expect, it } from "vitest";

import { buildReportsCsv } from "./csv-export-service";
import type { ActivityReport } from "@/lib/domain/types";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("CSV export service", () => {
  it("exports only requested statuses and escapes values", () => {
    const csv = buildReportsCsv(
      [
        makeReport("validated", {
          ...sampleMessages[0].expectedExtraction,
          notes: 'Kit "especial", revisar'
        }),
        makeReport("incomplete", sampleMessages[1].expectedExtraction)
      ],
      { statuses: ["validated"] }
    );

    expect(csv).toContain("report_id,raw_message_id,status,date,location");
    expect(csv).toContain('"Kit ""especial"", revisar"');
    expect(csv).not.toContain("Moreno");
  });

  it("can export incomplete reports separately", () => {
    const csv = buildReportsCsv(
      [
        makeReport("validated", sampleMessages[0].expectedExtraction),
        makeReport("incomplete", sampleMessages[1].expectedExtraction)
      ],
      { statuses: ["incomplete", "insufficient"] }
    );

    expect(csv).toContain("Moreno");
    expect(csv).not.toContain("San Martin");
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
    id: `report_${status}`,
    organizationId: "org_demo",
    rawMessageId: `raw_${status}`,
    status,
    validatedAt: status === "validated" ? "2026-06-06T00:00:00.000Z" : null,
    validatedBy: status === "validated" ? "00000000-0000-0000-0000-000000000001" : null,
    ...extraction
  };
}
