# Paisanos App Operativa Design

## Decision

This redesign focuses on the authenticated/operator product experience, not the
public landing page.

Paisanos should become an **operator console for ONGs**: a calm, precise system
where coordinators review WhatsApp activity reports, resolve missing fields,
close follow-up work, validate impact metrics, and produce monthly summaries.

The public `/` route can remain secondary for now. The product routes must stop
looking like a scaffold and start feeling like a professional daily tool.

## Product Thesis

The field team should keep using WhatsApp. The coordinator should get a
trustworthy operational console.

The app must make the loop visible:

```text
WhatsApp message -> extraction -> missing fields -> tasks -> validation -> metrics -> report
```

Every product surface should reinforce that Paisanos does not invent data and
does not publish impact before human validation.

## Scope

Included:

- Product navigation and shared app shell.
- Operational dashboard home at `/dashboard`.
- Reports inbox at `/dashboard/reports`.
- Report review cockpit at `/dashboard/reports/[id]`.
- Metrics at `/dashboard/metrics`.
- Monthly summary at `/dashboard/monthly-summary`.
- Internal intake tester at `/intake-tester`, clearly marked as internal.
- Shared UI primitives needed by these routes.
- Real-data empty, loading, error, and failed-processing states.

Excluded:

- Public landing redesign.
- Auth backend and roles implementation.
- New data providers.
- New charting dependency.
- GSAP or other motion dependency for the app shell.
- Mocked metrics or fake ONG data.

## Visual Direction

Use the approved **Agentic Console** direction from the broader design system,
but adapted for an app:

- Quiet surfaces, thin borders, restrained shadows.
- Product-led interface, not marketing decoration.
- Warm off-white background with crisp white panels.
- Atmospheric color only as subtle app chrome, never behind dense tables.
- Editorial restraint in page titles; compact sans-serif in operational panels.
- Status color is meaningful, sparse, and consistent.

The app should feel closer to a serious operations desk than a SaaS landing page.

## Information Architecture

### App Shell

All product routes use a shared `AppShell`.

Desktop uses a left navigation rail, a top context strip, and a main content
area sized to the route. Mobile uses a top navigation bar and single-column
content.

Primary nav items:

- Resumen
- Bandeja
- Metricas
- Cierre mensual
- Ingesta interna

Secondary status:

- `org_demo` or active organization name.
- Environment label such as `Demo Neon`.
- Configuration warning if OpenAI, Kapso, or database settings are missing.

## Routes

### `/dashboard`

Purpose: first screen for a coordinator.

It should answer:

- What needs review?
- What is incomplete?
- What follow-up work is open?
- What has been validated this month?

Required sections: operational metric strip, review queue preview,
missing-field questions preview, open follow-up tasks preview, recent
processing failures, and quick actions.

No fake charts. If data is absent, show a concrete empty state.

### `/dashboard/reports`

Purpose: daily report inbox.

Required behavior: fetch real reports from Neon, show counters by status, filter
by status without losing context, highlight incomplete/insufficient/sensitive
records, show question/task counts, and keep the table safe on mobile.

Rows should feel like work items, not content cards.

### `/dashboard/reports/[id]`

Purpose: review cockpit.

Layout:

- Left column: source evidence.
- Center column: extracted structured fields.
- Right column: operator panel.

Source evidence includes original text, transcription, message type, provider,
received timestamp, processing status, and processing error if failed.

Structured fields include date, location, program, activity type, people,
families, volunteers, items delivered, missing items, notes, and sensitive-data
flag.

Operator panel includes current report status, missing-field questions, open
follow-up tasks, next action, admin actions, and task close action.

The primary workflow is validation, so approve/edit actions must be visually
dominant over destructive actions.

### `/dashboard/metrics`

Purpose: validated impact view.

Required sections: metric strip from validated reports, status distribution,
persisted follow-up task summary, incomplete records summary, and links back to
source reports.

Avoid large decorative cards. Use compact metric tiles, rows, and simple
CSS/SVG bars if needed.

### `/dashboard/monthly-summary`

Purpose: reporting view.

Required sections: month selector, generated summary based only on validated
data, supporting metrics, export actions, and caveat when incomplete reports
exist.

The page must clearly separate generated narrative from source metrics.

### `/intake-tester`

Purpose: internal diagnostic tool, not a product workflow for volunteers.

Required changes: place it inside the app shell, mark it as `Ingesta interna`,
explain that it uses the real pipeline, show configuration errors clearly, and
link to the created report after success.

## Data Rules

- No mocked data in product routes.
- Existing seeded demo rows are acceptable only because they live in Neon and are
  explicitly marked as internal/demo data.
- Metrics must derive from repository methods, not hard-coded numbers.
- If a repository cannot load data, show a configuration/error state with the
  actual failure message safely summarized.
- If OpenAI/Kapso keys are missing, dashboards must still load existing data.

## Component Plan

Create focused components instead of a broad generic library.

Foundation:

- `AppShell`
- `AppNav`
- `PageHeader`
- `ConfigNotice`

Reports:

- `ReportStatusTabs`
- `ReportQueueTable`
- `ReportSourcePanel`
- `ReportValidationPanel`
- `ReportOperatorPanel`

Operations:

- `MetricStrip`
- `WorkQueuePanel`
- `FollowUpTaskPanel`
- `MissingQuestionsPanel`
- `ProcessingFailurePanel`

Forms:

- `FieldInput`
- `FieldTextarea`
- `SubmitBar`

Do not create generic abstractions until the third real use case. UI duplication
is acceptable when it keeps route-specific intent clear.

## Motion And Interaction

Product motion must be functional: hover states on rows/nav/actions, focus
states on inputs/buttons, subtle transitions for status changes, and no
scroll-jacking or GSAP in operational routes. A separate landing pass can use
heavier motion.

## Accessibility And Responsiveness

- Text must not overflow buttons, table cells, or panels.
- Destructive actions must be visually secondary and clearly labeled.
- Touch targets should be at least 40px high.
- Mobile report detail stacks as source, fields, then operator actions.
- Tables should become horizontally scrollable only inside their container, not
  the page.

## Acceptance Criteria

- `/dashboard` exists and is useful as the coordinator home.
- All product routes share the same app shell.
- Reports inbox shows real reports and status filters.
- Report detail is usable as a cockpit for validation.
- Missing questions and follow-up tasks are visible and actionable.
- Metrics and monthly summary use real persisted data.
- Internal intake tester is clearly internal and links to created reports.
- No route looks like default Tailwind scaffolding.
- No product route uses mocked metrics.
- Desktop and mobile browser checks cover `/dashboard`, `/dashboard/reports`,
  one report detail, `/dashboard/metrics`, `/dashboard/monthly-summary`, and
  `/intake-tester`.
- `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` pass.

## Risks

- Without auth, this is still not pilot-ready for sensitive data.
- Without OpenAI configured, intake tester cannot complete extraction, but it
  must show the failure cleanly.
- Without enough real reports, some metric surfaces may be sparse; empty states
  must be useful, not decorative.
