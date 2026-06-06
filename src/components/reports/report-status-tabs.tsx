import Link from "next/link";

import type { ReportStatus } from "@/lib/domain/types";
import type { ReportStatusCounts } from "@/lib/persistence/reports-repository";
import { cn } from "@/lib/utils";

const statuses: Array<{ value: ReportStatus | "all"; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "pending_validation", label: "Pendientes" },
  { value: "incomplete", label: "Incompletos" },
  { value: "insufficient", label: "Insuficientes" },
  { value: "validated", label: "Validados" },
  { value: "discarded", label: "Descartados" },
  { value: "duplicate", label: "Duplicados" }
];

export function ReportStatusTabs({
  activeStatus,
  counts
}: {
  activeStatus?: ReportStatus;
  counts: ReportStatusCounts;
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return (
    <nav className="flex gap-2 overflow-x-auto pb-2" aria-label="Estados">
      {statuses.map((status) => {
        const active =
          status.value === "all" ? !activeStatus : activeStatus === status.value;
        const href =
          status.value === "all"
            ? "/dashboard/reports"
            : `/dashboard/reports?status=${status.value}`;
        const count = status.value === "all" ? total : counts[status.value];

        return (
          <Link
            key={status.value}
            href={href}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium transition",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {status.label}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs",
                active ? "bg-white/15" : "bg-muted"
              )}
            >
              {count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
