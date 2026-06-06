# WhatsApp ONGs MVP Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the first production-grade slice where an ONG activity report sent through real WhatsApp/Kapso as text/audio becomes a validated dashboard record, metrics, CSV export, and monthly summary.

**Architecture:** Use a thin Next.js UI/API layer over explicit services for message intake, transcription, extraction, validation, metrics, and export. Kapso, OpenAI, and Neon Postgres are first-class integrations from day one; local fixtures are allowed only for tests, never as the runtime path.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind, shadcn/ui, Neon Postgres, OpenAI, Kapso.

---

## Assumptions

- The current workspace only contains docs, so implementation starts by scaffolding a new app in this repo.
- Real WhatsApp/Kapso is required for the product path.
- Real OpenAI is required for transcription and extraction.
- Real Neon Postgres is required for persistence; local tests can use fixtures but runtime code cannot fall back to in-memory storage.
- Business logic belongs in services/use-cases, not controllers or route handlers.
- Secrets must never be committed. Runtime must fail clearly when required env vars are missing.

## Task 1: Scaffold App

**Files:**

- Create: `package.json`
- Create: `src/app/page.tsx`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `tsconfig.json`
- Create: `.env.example`
- Create: `src/lib/config/env.ts`

**Steps:**

1. Create a Next.js App Router TypeScript app in the workspace.
2. Add Tailwind and basic shadcn/ui setup.
3. Add `.env.example` using [brief variables](../12-brief-implementacion-codex.md).
4. Add env validation for Neon, Kapso, OpenAI, and app URL.
5. Run `npm run build`.
6. Commit as `chore: scaffold real app`.

## Task 2: Define Core Types and Demo Fixtures

**Files:**

- Create: `src/lib/domain/types.ts`
- Create: `src/lib/fixtures/sample-messages.ts`

**Steps:**

1. Define `InboundMessage`, `RawMessage`, `ActivityReport`, `ReportStatus`, and `ExtractedActivityReport`.
2. Add 5 sample messages from [demo validation](../11-demo-y-validacion.md).
3. Add expected extraction outputs.
4. Write unit tests for sample fixture shape.
5. Run tests.
6. Commit as `chore: add domain types and fixtures`.

## Task 3: Add Persistence Boundary

**Files:**

- Create: `neon/schema.sql`
- Create: `src/lib/database/client.ts`
- Create: `src/lib/persistence/reports-repository.ts`

**Steps:**

1. Convert [modelo de datos](../06-modelo-datos.md) into SQL.
2. Implement Neon repository functions using server-side clients only.
3. Keep repository functions simple: create raw message, create report, update report, list reports, compute monthly metrics.
4. Enable RLS, admin membership policies, audit logs, and storage bucket for inbound media.
5. Test repository mapping with fixture payloads; verify SQL on the real Neon project when credentials are available.
6. Commit as `feat: add neon persistence boundary`.

## Task 4: Implement Extraction Service

**Files:**

- Create: `src/lib/services/extraction-service.ts`
- Create: `src/lib/services/openai-extractor.ts`
- Create: `src/lib/services/openai-transcription-service.ts`
- Test: `src/lib/services/extraction-service.test.ts`

**Steps:**

1. Write tests for the 5 sample messages.
2. Implement OpenAI extractor with structured JSON validation.
3. Implement OpenAI transcription for audio files or Kapso transcript passthrough when provided.
4. Enforce `null` for missing fields.
5. Enforce sensitive-data flag for health/minors/name-like examples.
6. Runtime must fail clearly if OpenAI config is missing.
7. Commit as `feat: extract activity reports with openai`.

## Task 5: Implement Message Intake Use Case

**Files:**

- Create: `src/lib/use-cases/ingest-message.ts`
- Create: `src/lib/services/confirmation-message.ts`
- Create: `src/lib/services/kapso-provider.ts`
- Create: `src/app/api/webhooks/kapso/route.ts`
- Test: `src/lib/use-cases/ingest-message.test.ts`

**Steps:**

1. Keep route handler thin: verify Kapso webhook, parse request, call use-case, return JSON.
2. In use-case, save raw message, persist media metadata, transcribe if needed, extract report, save pending report, build confirmation.
3. Send confirmation through Kapso when a reply is allowed.
4. Generate one clarification question when a critical field is missing.
5. Test text and audio webhook parsing with real Kapso payload shapes.
6. Commit as `feat: ingest kapso activity messages`.

## Task 6: Build Operator Intake Tester

**Files:**

- Create: `src/app/intake-tester/page.tsx`
- Create: `src/components/intake/intake-tester.tsx`

**Steps:**

1. Build an internal tester that posts to the same ingestion use-case with explicit "test source" labeling.
2. Require real Neon/OpenAI config even in tester mode.
3. Show saved raw message, extraction, confirmation, and report ID.
4. Verify mobile and desktop layout.
5. Commit as `feat: add intake tester`.

## Task 7: Build Reports Dashboard

**Files:**

- Create: `src/app/dashboard/reports/page.tsx`
- Create: `src/app/dashboard/reports/[id]/page.tsx`
- Create: `src/components/reports/reports-table.tsx`
- Create: `src/components/reports/report-detail-form.tsx`
- Create: `src/lib/use-cases/validate-report.ts`

**Steps:**

1. List pending, incomplete, validated, sensitive, duplicate, insufficient, and discarded reports.
2. Show message original, transcription, extracted fields, confidence, and alerts.
3. Allow edit and approve.
4. Do not update metrics until validation.
5. Commit as `feat: add report validation dashboard`.

## Task 8: Metrics and Monthly Summary

**Files:**

- Create: `src/lib/services/metrics-service.ts`
- Create: `src/lib/services/monthly-summary-service.ts`
- Create: `src/app/dashboard/metrics/page.tsx`
- Create: `src/app/dashboard/monthly-summary/page.tsx`

**Steps:**

1. Compute metrics from validated reports only.
2. Add summary cards.
3. Generate simple monthly summary text.
4. Add source count and incomplete count.
5. Commit as `feat: add metrics and monthly summary`.

## Task 9: CSV Export

**Files:**

- Create: `src/lib/services/csv-export-service.ts`
- Create: `src/app/api/exports/reports.csv/route.ts`
- Test: `src/lib/services/csv-export-service.test.ts`

**Steps:**

1. Export validated reports.
2. Escape CSV safely.
3. Include source report IDs.
4. Export incomplete reports separately.
5. Add dashboard download buttons.
6. Commit as `feat: export reports`.

## Task 10: Final Verification

**Files:**

- Modify: `README.md`

**Steps:**

1. Run `npm run lint`.
2. Run `npm test`.
3. Run `npm run build`.
4. Start local dev server.
5. Verify `/intake-tester`, `/dashboard/reports`, `/dashboard/metrics`, and `/dashboard/monthly-summary`.
6. Update README with setup and demo script.
7. Commit as `docs: add setup and demo instructions`.
