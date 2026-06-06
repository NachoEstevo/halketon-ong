import type { ReportStatus } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const labels: Record<ReportStatus, string> = {
  pending_validation: "Pendiente",
  incomplete: "Incompleto",
  validated: "Validado",
  discarded: "Descartado",
  duplicate: "Duplicado",
  insufficient: "Insuficiente"
};

const classes: Record<ReportStatus, string> = {
  pending_validation: "border-info/25 bg-info/10 text-info",
  incomplete: "border-warning/30 bg-warning/10 text-warning",
  validated: "border-success/30 bg-success/10 text-success",
  discarded: "border-muted-foreground/20 bg-muted text-muted-foreground",
  duplicate: "border-muted-foreground/20 bg-muted text-muted-foreground",
  insufficient: "border-danger/30 bg-danger/10 text-danger"
};

export function StatusPill({
  status,
  className
}: {
  status: ReportStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-medium",
        classes[status],
        className
      )}
    >
      {labels[status]}
    </span>
  );
}
