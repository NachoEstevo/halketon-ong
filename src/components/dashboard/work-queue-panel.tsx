import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function WorkQueuePanel({
  title,
  description,
  actionHref,
  actionLabel,
  children,
  empty
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  children?: ReactNode;
  empty?: ReactNode;
}) {
  const hasChildren = Boolean(children);

  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actionHref && actionLabel ? (
          <Button asChild size="sm" variant="outline">
            <Link href={actionHref}>{actionLabel}</Link>
          </Button>
        ) : null}
      </div>
      <div className="mt-5">
        {hasChildren ? children : <EmptyState>{empty}</EmptyState>}
      </div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-background/65 p-5 text-sm leading-6 text-muted-foreground">
      {children}
    </div>
  );
}
