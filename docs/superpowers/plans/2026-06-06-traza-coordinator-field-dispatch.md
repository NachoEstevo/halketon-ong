# Traza Coordinator Field Dispatch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the V1 coordinator field-dispatch workflow where coordinators create real field tasks, volunteers check in by WhatsApp, Traza sends the assignment inside the user-initiated window, and completion reports link back to the task.

**Architecture:** Add focused field-task tables and repositories beside the current report pipeline. A new inbound use case classifies WhatsApp messages before extraction, handles check-ins directly, and delegates completion reports to the existing `ingestMessage` flow before linking the report. Dashboard routes expose task board, task creation, and task detail without adding a new dependency.

**Tech Stack:** Next.js App Router, React server actions, Neon Postgres, Kapso WhatsApp SDK, Vitest, TypeScript.

---

### Task 1: Persistence Model

**Files:**
- Modify: `neon/schema.sql`
- Modify: `neon/seed-demo.sql`
- Modify: `src/lib/domain/types.ts`
- Create: `src/lib/persistence/contacts-repository.ts`
- Create: `src/lib/persistence/field-tasks-repository.ts`
- Test: `src/lib/persistence/field-tasks-repository.test.ts`

- [ ] Add `field_tasks`, `field_task_assignments`, `volunteer_check_ins`, and `field_task_reports` tables with indexes, constraints, and update triggers.
- [ ] Add domain types for contacts, field tasks, assignments, check-ins, reports, and dashboard rows.
- [ ] Implement a contacts repository for active volunteer lookup, lookup by phone, and create-on-task.
- [ ] Implement a field-task repository with create/list/detail/match/check-in/link-report/status methods.
- [ ] Add mapper tests for field-task rows and contact rows.
- [ ] Run `npm test -- src/lib/persistence/field-tasks-repository.test.ts`.
- [ ] Commit as `feat: add field task persistence`.

### Task 2: WhatsApp Field Workflow

**Files:**
- Create: `src/lib/services/field-task-messages.ts`
- Create: `src/lib/use-cases/process-inbound-message.ts`
- Modify: `src/app/api/webhooks/kapso/route.ts`
- Test: `src/lib/services/field-task-messages.test.ts`
- Test: `src/lib/use-cases/process-inbound-message.test.ts`

- [ ] Write failing tests for greeting/location check-in detection and assignment copy.
- [ ] Implement `looksLikeCheckIn`, `buildAssignmentMessage`, and `buildNoAssignmentMessage`.
- [ ] Write failing tests for assigned-volunteer check-in, unknown-volunteer check-in, completion report linking, and normal report fallback.
- [ ] Implement `processInboundMessage` with dependencies for contacts, field tasks, report ingest, and WhatsApp send.
- [ ] Update the Kapso webhook route to call `processInboundMessage`.
- [ ] Run targeted tests for the new use case and message service.
- [ ] Commit as `feat: route whatsapp messages through field dispatch`.

### Task 3: Coordinator Dashboard Routes

**Files:**
- Modify: `src/components/app/app-shell.tsx`
- Create: `src/components/field-tasks/field-task-board.tsx`
- Create: `src/components/field-tasks/field-task-form.tsx`
- Create: `src/components/field-tasks/field-task-detail.tsx`
- Create: `src/app/dashboard/field-tasks/page.tsx`
- Create: `src/app/dashboard/field-tasks/new/page.tsx`
- Create: `src/app/dashboard/field-tasks/[id]/page.tsx`

- [ ] Add `Tareas de campo` to app navigation.
- [ ] Build task board with real rows grouped by status.
- [ ] Build task creation form with existing volunteer selector and quick new volunteer fields.
- [ ] Build task detail cockpit with assignment, check-in timeline, linked report, and actions.
- [ ] Add server actions for create, cancel, close, and retry assignment send.
- [ ] Run `npm run typecheck`.
- [ ] Commit as `feat: add coordinator field task dashboard`.

### Task 4: Summary Integration And Verification

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/components/dashboard/dashboard-summary.tsx`
- Modify: `docs/13-estado-actual-y-backlog.md`

- [ ] Add a compact field-work panel to the main dashboard using real field-task rows.
- [ ] Update current-state docs to mention Traza field dispatch and the remaining template/auth gaps.
- [ ] Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`.
- [ ] Apply `neon/schema.sql` to the configured Neon database.
- [ ] Verify via SQL that field tables exist and seeded/demo rows are queryable.
- [ ] Start the local dev server and inspect `/dashboard`, `/dashboard/field-tasks`, `/dashboard/field-tasks/new`, and one field-task detail in the browser.
- [ ] If production env is still configured, deploy to Vercel and validate the route renders.
- [ ] Commit verification/doc fixes as needed.

