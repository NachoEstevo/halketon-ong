# Paisanos App Operativa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Paisanos product routes into a professional ONG operations console backed only by real persisted data.

**Architecture:** Add a shared app shell, focused route components, and small repository/query additions for operational counts. Keep controllers thin: pages load data, services shape summaries, components render state, use-cases mutate data.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind v4, Neon Postgres, existing lucide-react icons, existing Vitest/ESLint/TypeScript checks. Do not add UI, chart, or motion dependencies in this pass.

---

## File Structure

Create:

- `src/components/app/app-shell.tsx` - product shell and navigation.
- `src/components/app/page-header.tsx` - route header with actions/context.
- `src/components/dashboard/dashboard-summary.tsx` - operational home sections.
- `src/components/dashboard/work-queue-panel.tsx` - reusable work queue previews.
- `src/components/reports/report-status-tabs.tsx` - report status filters/counters.
- `src/components/reports/report-queue-table.tsx` - redesigned reports inbox.
- `src/components/reports/report-source-panel.tsx` - source evidence panel.
- `src/components/reports/report-validation-panel.tsx` - editable extracted fields.
- `src/components/reports/report-operator-panel.tsx` - questions, tasks, admin actions.
- `src/lib/services/dashboard-summary.ts` - pure summary shaping.
- `src/lib/services/dashboard-summary.test.ts` - summary tests.
- `src/app/dashboard/page.tsx` - coordinator home.

Modify:

- `src/app/globals.css` - app tokens, typography, surfaces.
- `src/components/ui/button.tsx` - stronger variants and sizes.
- `src/components/ui/status-pill.tsx` - richer status semantics.
- `src/lib/persistence/reports-repository.ts` - status counts and processing failures.
- `src/lib/persistence/report-operations-repository.ts` - org-level questions/tasks and operation counts.
- `src/app/dashboard/reports/page.tsx` - load counters and render new inbox.
- `src/app/dashboard/reports/[id]/page.tsx` - render cockpit components.
- `src/app/dashboard/metrics/page.tsx` - operational metric layout.
- `src/app/dashboard/monthly-summary/page.tsx` - reporting layout.
- `src/app/intake-tester/page.tsx` - move tester into product shell.
- `src/components/intake/intake-tester.tsx` - clearer internal-tool states.

---

### Task 1: Operational Data Helpers

**Files:**
- Create: `src/lib/services/dashboard-summary.ts`
- Create: `src/lib/services/dashboard-summary.test.ts`
- Modify: `src/lib/persistence/reports-repository.ts`
- Modify: `src/lib/persistence/report-operations-repository.ts`

- [ ] **Step 1: Write summary tests**

```ts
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
```

- [ ] **Step 2: Run the failing test**

Run: `npm test -- src/lib/services/dashboard-summary.test.ts`

Expected: fails because `dashboard-summary.ts` does not exist.

- [ ] **Step 3: Implement the pure summary service**

```ts
import type { ReportStatus } from "@/lib/domain/types";
import type { MonthlyMetrics } from "@/lib/persistence/reports-repository";

export type ReportStatusCounts = Record<ReportStatus, number>;

export function buildDashboardSummary(input: {
  reportStatusCounts: ReportStatusCounts;
  openTasks: number;
  pendingQuestions: number;
  processingFailures: number;
  monthlyMetrics: MonthlyMetrics;
}) {
  return {
    needsReview:
      input.reportStatusCounts.pending_validation +
      input.reportStatusCounts.incomplete +
      input.reportStatusCounts.insufficient,
    pendingValidation: input.reportStatusCounts.pending_validation,
    incomplete: input.reportStatusCounts.incomplete,
    insufficient: input.reportStatusCounts.insufficient,
    validatedThisMonth: input.monthlyMetrics.activitiesRegistered,
    peopleReached: input.monthlyMetrics.peopleReached,
    familiesReached: input.monthlyMetrics.familiesReached,
    openTasks: input.openTasks,
    pendingQuestions: input.pendingQuestions,
    processingFailures: input.processingFailures
  };
}
```

- [ ] **Step 4: Add repository methods**

Add to `createReportsRepository()`:

```ts
async countReportsByStatus(organizationId: string) {
  const rows = await client.query<{ status: ReportStatus; count: string | number }>(
    `select status, count(*) as count
      from ${schema}.activity_reports
      where organization_id = $1
      group by status`,
    [organizationId]
  );

  const counts: Record<ReportStatus, number> = {
    pending_validation: 0,
    incomplete: 0,
    validated: 0,
    discarded: 0,
    duplicate: 0,
    insufficient: 0
  };

  for (const row of rows) counts[row.status] = Number(row.count);
  return counts;
},

async listRecentProcessingFailures(organizationId: string, limit = 5) {
  const rows = await client.query<RawMessageRow & { processing_error: string | null }>(
    `select *
      from ${schema}.raw_messages
      where organization_id = $1
        and processing_status = 'failed'
      order by updated_at desc
      limit $2`,
    [organizationId, limit]
  );

  return rows.map(mapRawMessageRow);
}
```

Add to `createReportOperationsRepository()`:

```ts
async countPendingMissingFieldQuestions(organizationId: string) {
  const rows = await client.query<{ count: string | number }>(
    `select count(*) as count
      from ${schema}.missing_field_questions
      where organization_id = $1
        and status = 'pending'`,
    [organizationId]
  );

  return Number(requireRow(rows, "count pending missing field questions").count);
},

async listOpenFollowUpTasksForOrganization(organizationId: string, limit = 8) {
  const rows = await client.query<FollowUpTaskRow>(
    `select *
      from ${schema}.follow_up_tasks
      where organization_id = $1
        and status = 'open'
      order by created_at desc
      limit $2`,
    [organizationId, limit]
  );

  return rows.map(mapFollowUpTaskRow);
},

async listPendingQuestionsForOrganization(organizationId: string, limit = 8) {
  const rows = await client.query<MissingFieldQuestionRow>(
    `select *
      from ${schema}.missing_field_questions
      where organization_id = $1
        and status = 'pending'
      order by created_at desc
      limit $2`,
    [organizationId, limit]
  );

  return rows.map(mapMissingFieldQuestionRow);
}
```

- [ ] **Step 5: Verify and commit**

Run:

```bash
npm test -- src/lib/services/dashboard-summary.test.ts
npm run typecheck
```

Expected: both pass.

Commit:

```bash
git add src/lib/services/dashboard-summary.ts src/lib/services/dashboard-summary.test.ts src/lib/persistence/reports-repository.ts src/lib/persistence/report-operations-repository.ts
git commit -m "feat: add operational dashboard data helpers"
```

---

### Task 2: App Shell And Visual Foundation

**Files:**
- Create: `src/components/app/app-shell.tsx`
- Create: `src/components/app/page-header.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/ui/button.tsx`
- Modify: `src/components/ui/status-pill.tsx`

- [ ] **Step 1: Add product tokens**

Update `src/app/globals.css` with semantic tokens:

```css
:root {
  --background: #f6f4ee;
  --foreground: #23211d;
  --card: #fffefa;
  --card-foreground: #23211d;
  --muted: #ece8dc;
  --muted-foreground: #68675f;
  --border: #ddd7ca;
  --primary: #23211d;
  --primary-foreground: #ffffff;
  --success: #4f7a5f;
  --warning: #a06f2c;
  --danger: #a34f48;
  --info: #55798d;
  --ring: #2f6f65;
}
```

Keep existing Tailwind `@theme inline`, adding the new color mappings.

- [ ] **Step 2: Create `AppShell`**

Use a left rail on desktop and top nav on mobile:

```tsx
import Link from "next/link";
import { BarChart3, FileText, Home, Inbox, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { href: "/dashboard", label: "Resumen", icon: Home },
  { href: "/dashboard/reports", label: "Bandeja", icon: Inbox },
  { href: "/dashboard/metrics", label: "Metricas", icon: BarChart3 },
  { href: "/dashboard/monthly-summary", label: "Cierre", icon: FileText },
  { href: "/intake-tester", label: "Ingesta", icon: MessageCircle }
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid min-h-screen w-full max-w-[1500px] grid-cols-1 lg:grid-cols-[248px_1fr]">
        <aside className="hidden border-r border-border bg-card/70 px-4 py-5 lg:block">
          <Link href="/dashboard" className="text-xl font-semibold">Paisanos</Link>
          <nav className="mt-8 grid gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `PageHeader`**

```tsx
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
```

- [ ] **Step 4: Verify and commit**

Run:

```bash
npm run lint
npm run typecheck
```

Commit:

```bash
git add src/components/app src/app/globals.css src/components/ui/button.tsx src/components/ui/status-pill.tsx
git commit -m "feat: add paisanos app shell"
```

---

### Task 3: Coordinator Dashboard Home

**Files:**
- Create: `src/app/dashboard/page.tsx`
- Create: `src/components/dashboard/dashboard-summary.tsx`
- Create: `src/components/dashboard/work-queue-panel.tsx`

- [ ] **Step 1: Build `/dashboard` loader**

Load real data only:

```tsx
import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { ConfigError } from "@/components/ui/config-error";
import { getAppEnv } from "@/lib/config/env";
import { createReportOperationsRepository } from "@/lib/persistence/report-operations-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";
import { buildDashboardSummary } from "@/lib/services/dashboard-summary";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const result = await loadDashboard();
  if ("error" in result) return <AppShell><ConfigError error={result.error} /></AppShell>;

  return (
    <AppShell>
      <PageHeader title="Resumen operativo" description="Partes, faltantes y seguimientos reales de la organizacion." />
      <DashboardSummary {...result} />
    </AppShell>
  );
}
```

- [ ] **Step 2: Render summary and queues**

`DashboardSummary` shows metric strip plus queue panels. Keep empty states concrete:

```tsx
export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
      {children}
    </div>
  );
}
```

- [ ] **Step 3: Verify browser**

Run dev server and open:

```bash
npm run dev -- -p 3001
```

Browser check:

- `/dashboard` loads.
- Metric strip uses current Neon counts.
- No fake numbers appear.
- Mobile width does not create page-level horizontal scroll.

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/page.tsx src/components/dashboard
git commit -m "feat: add coordinator dashboard home"
```

---

### Task 4: Reports Inbox Redesign

**Files:**
- Create: `src/components/reports/report-status-tabs.tsx`
- Create: `src/components/reports/report-queue-table.tsx`
- Modify: `src/app/dashboard/reports/page.tsx`

- [ ] **Step 1: Add status filter contract**

Use `searchParams.status` and accept only known `ReportStatus` values.

```ts
function reportStatus(value: string | undefined) {
  const statuses = [
    "pending_validation",
    "incomplete",
    "validated",
    "discarded",
    "duplicate",
    "insufficient"
  ] as const;

  return statuses.find((status) => status === value);
}
```

- [ ] **Step 2: Render status tabs**

Tabs should link to `/dashboard/reports?status=incomplete`, not client state.

- [ ] **Step 3: Replace old table**

`ReportQueueTable` must show:

- date
- location
- activity
- people
- status
- confidence
- sensitive alert
- missing-field count
- follow-up count
- review link

For this pass, derive row operation counts from report fields:
`missing_required_fields.length` and `follow_ups.length + missing_items.length`.
Persisted per-report counts require a separate query contract and are outside
this implementation plan.

- [ ] **Step 4: Verify and commit**

Run:

```bash
npm run lint
npm run typecheck
```

Browser check `/dashboard/reports` and `/dashboard/reports?status=incomplete`.

Commit:

```bash
git add src/app/dashboard/reports/page.tsx src/components/reports/report-status-tabs.tsx src/components/reports/report-queue-table.tsx
git commit -m "feat: redesign reports inbox"
```

---

### Task 5: Report Review Cockpit

**Files:**
- Create: `src/components/reports/report-source-panel.tsx`
- Create: `src/components/reports/report-validation-panel.tsx`
- Create: `src/components/reports/report-operator-panel.tsx`
- Modify: `src/components/reports/report-detail-form.tsx`
- Modify: `src/app/dashboard/reports/[id]/page.tsx`

- [ ] **Step 1: Split the existing detail form**

Move current source display into `ReportSourcePanel`.

Move current editable fields into `ReportValidationPanel`.

Move current questions/tasks/actions into `ReportOperatorPanel`.

- [ ] **Step 2: Preserve all server actions**

Do not change behavior for:

- `approveReport`
- `handleAdminAction`
- `closeFollowUpTask`

Only change layout and component boundaries.

- [ ] **Step 3: Build cockpit layout**

Desktop grid:

```tsx
<div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr_0.9fr]">
  <ReportSourcePanel />
  <ReportValidationPanel />
  <ReportOperatorPanel />
</div>
```

Mobile: natural single-column stack.

- [ ] **Step 4: Verify actions in browser**

Use a seeded incomplete report:

```text
/dashboard/reports/00000000-0000-0000-0000-000000000202
```

Check:

- questions visible
- open tasks visible
- `Pedir aclaracion` keeps report incomplete
- `Cerrar` task changes task state
- `Aprobar` returns to inbox

- [ ] **Step 5: Commit**

```bash
git add src/components/reports src/app/dashboard/reports/[id]/page.tsx
git commit -m "feat: redesign report review cockpit"
```

---

### Task 6: Metrics, Monthly Summary, And Intake Tool

**Files:**
- Modify: `src/app/dashboard/metrics/page.tsx`
- Modify: `src/app/dashboard/monthly-summary/page.tsx`
- Modify: `src/app/intake-tester/page.tsx`
- Modify: `src/components/intake/intake-tester.tsx`

- [ ] **Step 1: Wrap pages in `AppShell`**

Every product route should share the same chrome.

- [ ] **Step 2: Redesign metrics**

Use compact metric tiles and source-linked sections:

- validated activities
- people reached
- families reached
- open follow-ups
- incomplete reports
- source count

No chart dependency. Use simple CSS bars only when values are available.

- [ ] **Step 3: Redesign monthly summary**

Keep the generated text prominent, with supporting metric tiles and CSV links.
Add caveat text when `incompleteReports > 0`.

- [ ] **Step 4: Redesign intake tester**

Copy must say:

```text
Ingesta interna
Usa el mismo pipeline real de WhatsApp: guarda RawMessage, procesa OpenAI y actualiza Neon.
```

After successful response, render a link to `/dashboard/reports/{reportId}`.
On failure, show the real error in a restrained inline alert.

- [ ] **Step 5: Verify and commit**

Run:

```bash
npm run lint
npm run typecheck
```

Browser check:

- `/dashboard/metrics`
- `/dashboard/monthly-summary`
- `/intake-tester`

Commit:

```bash
git add src/app/dashboard/metrics/page.tsx src/app/dashboard/monthly-summary/page.tsx src/app/intake-tester/page.tsx src/components/intake/intake-tester.tsx
git commit -m "feat: polish metrics summary and intake surfaces"
```

---

### Task 7: Final Verification And Push

**Files:**
- Modify docs only if implementation reveals a real product change.

- [ ] **Step 1: Run full checks**

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Expected:

- all tests pass
- lint exits 0
- typecheck exits 0
- build exits 0

- [ ] **Step 2: Browser verification**

With dev server running on `3001`, verify desktop and mobile widths for:

- `/dashboard`
- `/dashboard/reports`
- `/dashboard/reports?status=incomplete`
- `/dashboard/reports/00000000-0000-0000-0000-000000000202`
- `/dashboard/metrics`
- `/dashboard/monthly-summary`
- `/intake-tester`

Check:

- no page-level horizontal scrollbar
- button text is visible
- dense tables fit in their containers
- destructive actions are secondary
- empty/error states are legible

- [ ] **Step 3: Git status and push**

```bash
git status --short --branch
git push origin main
```

Expected: branch is clean and `origin/main` includes all app redesign commits.
