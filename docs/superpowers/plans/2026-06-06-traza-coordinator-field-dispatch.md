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

- [x] Add `field_tasks`, `field_task_assignments`, `volunteer_check_ins`, and `field_task_reports` tables with indexes, constraints, and update triggers.
- [x] Add domain types for contacts, field tasks, assignments, check-ins, reports, and dashboard rows.
- [x] Implement a contacts repository for active volunteer lookup, lookup by phone, and create-on-task.
- [x] Implement a field-task repository with create/list/detail/match/check-in/link-report/status methods.
- [x] Add mapper tests for field-task rows and contact rows.
- [x] Run `npm test -- src/lib/persistence/field-tasks-repository.test.ts`.
- [x] Commit as `feat: add field task persistence`.

### Task 2: WhatsApp Field Workflow

**Files:**
- Create: `src/lib/services/field-task-messages.ts`
- Create: `src/lib/use-cases/process-inbound-message.ts`
- Modify: `src/app/api/webhooks/kapso/route.ts`
- Test: `src/lib/services/field-task-messages.test.ts`
- Test: `src/lib/use-cases/process-inbound-message.test.ts`

- [x] Write failing tests for greeting/location check-in detection and assignment copy.
- [x] Implement `looksLikeCheckIn`, `buildAssignmentMessage`, and `buildNoAssignmentMessage`.
- [x] Write failing tests for assigned-volunteer check-in, unknown-volunteer check-in, completion report linking, and normal report fallback.
- [x] Implement `processInboundMessage` with dependencies for contacts, field tasks, report ingest, and WhatsApp send.
- [x] Update the Kapso webhook route to call `processInboundMessage`.
- [x] Run targeted tests for the new use case and message service.
- [x] Commit as `feat: route whatsapp messages through field dispatch`.

### Task 3: Coordinator Dashboard Routes

**Files:**
- Modify: `src/components/app/app-shell.tsx`
- Create: `src/components/field-tasks/field-task-board.tsx`
- Create: `src/components/field-tasks/field-task-form.tsx`
- Create: `src/components/field-tasks/field-task-detail.tsx`
- Create: `src/app/dashboard/field-tasks/page.tsx`
- Create: `src/app/dashboard/field-tasks/new/page.tsx`
- Create: `src/app/dashboard/field-tasks/[id]/page.tsx`

- [x] Add `Tareas de campo` to app navigation.
- [x] Build task board with real rows grouped by status.
- [x] Build task creation form with existing volunteer selector and quick new volunteer fields.
- [x] Build task detail cockpit with assignment, check-in timeline, linked report, and actions.
- [x] Add server actions for create, cancel, close, and retry assignment send.
- [x] Run `npm run typecheck`.
- [x] Commit as `feat: add coordinator field task dashboard`.

### Task 4: Summary Integration And Verification

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/components/dashboard/dashboard-summary.tsx`
- Modify: `docs/13-estado-actual-y-backlog.md`

- [x] Add a compact field-work panel to the main dashboard using real field-task rows.
- [x] Update current-state docs to mention Traza field dispatch and the remaining template/auth gaps.
- [x] Run `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`.
- [x] Apply `neon/schema.sql` to the configured Neon database.
- [x] Verify via SQL that field tables exist and seeded/demo rows are queryable.
- [x] Start the local dev server and inspect `/dashboard`, `/dashboard/field-tasks`, `/dashboard/field-tasks/new`, and one field-task detail in the browser.
- [ ] If production env is still configured, deploy to Vercel and validate the route renders.
- [x] Commit verification/doc fixes as needed.

Note: the Codex in-app browser blocked direct localhost navigation with
`ERR_BLOCKED_BY_CLIENT`; route inspection was completed through SSR HTTP checks
against the active local dev server plus a signed local webhook smoke test.
