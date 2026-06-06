import { NextResponse } from "next/server";

import { getAppEnv } from "@/lib/config/env";
import type { ReportStatus } from "@/lib/domain/types";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { buildReportsCsv } from "@/lib/services/csv-export-service";

const exportStatusMap: Record<"validated" | "incomplete", ReportStatus[]> = {
  validated: ["validated"],
  incomplete: ["incomplete", "insufficient"]
};

export async function GET(request: Request) {
  const env = getAppEnv();
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "validated";
  const statuses = statusesForExportType(type);
  const repository = createReportsRepository();
  const reports = (
    await Promise.all(
      statuses.map((status) =>
        repository.listActivityReports({
          organizationId: env.DEMO_ORGANIZATION_ID,
          status,
          limit: 1000
        })
      )
    )
  ).flat();
  const csv = buildReportsCsv(reports, { statuses });

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="paisanos-${type}-reports.csv"`
    }
  });
}

function statusesForExportType(type: string): ReportStatus[] {
  if (type === "incomplete") {
    return exportStatusMap.incomplete;
  }

  return exportStatusMap.validated;
}
