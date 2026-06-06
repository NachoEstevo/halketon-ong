# Traza Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 7-step onboarding wizard that lets a non-technical ONG create its Traza workspace, connect WhatsApp through Kapso or a support handoff, seed operational data, send one real WhatsApp test message, and land on the first dashboard parte.

**Architecture:** Add a focused onboarding domain beside the existing report pipeline. Persist setup state in dedicated onboarding/WhatsApp tables, keep controllers/server actions thin, and use services/use-cases for validation, Kapso Platform calls, and first-report verification. Store V1 program/sede defaults in `organizations.settings` to avoid new normalization until there are more use cases.

**Tech Stack:** Next.js App Router, React server components/actions, TypeScript, Neon Postgres, Kapso Platform API, existing Kapso WhatsApp SDK, Vitest.

---

## Isolation From `field-tasks`

Do not modify these files while implementing onboarding:

- `src/lib/persistence/field-tasks-repository.ts`
- `src/lib/persistence/field-tasks-mappers.ts`
- `src/lib/services/field-task-messages.ts`
- `docs/superpowers/specs/2026-06-06-coordinator-field-dispatch-design.md`
- `docs/superpowers/plans/2026-06-06-traza-coordinator-field-dispatch.md`

The only likely merge touchpoint is `src/app/api/webhooks/kapso/route.ts`.
Handle that change by routing organization resolution through onboarding
connection data while preserving the existing `ingestMessage` call.

## File Structure

- Modify: `neon/schema.sql` - add onboarding state, WhatsApp connection, invites, and events.
- Modify: `src/lib/domain/types.ts` - add onboarding and WhatsApp connection types.
- Modify: `src/lib/config/env.ts` - add Kapso Platform env parsing that does not require `KAPSO_PHONE_NUMBER_ID`.
- Create: `src/lib/persistence/onboarding-repository.ts` - persistence for sessions, invites, contacts, org settings, and connections.
- Test: `src/lib/persistence/onboarding-repository.test.ts`
- Create: `src/lib/services/onboarding-validation.ts` - pure validation and normalization for each wizard step.
- Test: `src/lib/services/onboarding-validation.test.ts`
- Create: `src/lib/services/kapso-platform.ts` - Kapso customer, setup-link, webhook, and failure mapping client.
- Test: `src/lib/services/kapso-platform.test.ts`
- Create: `src/lib/use-cases/save-onboarding-step.ts` - step orchestration.
- Create: `src/lib/use-cases/verify-first-whatsapp-report.ts` - first real report gate.
- Test: `src/lib/use-cases/save-onboarding-step.test.ts`
- Test: `src/lib/use-cases/verify-first-whatsapp-report.test.ts`
- Create: `src/components/onboarding/onboarding-wizard.tsx`
- Create: `src/components/onboarding/onboarding-stepper.tsx`
- Create: `src/components/onboarding/onboarding-errors.tsx`
- Create: `src/app/onboarding/page.tsx`
- Create: `src/app/onboarding/actions.ts`
- Create: `src/app/onboarding/whatsapp/success/route.ts`
- Create: `src/app/onboarding/whatsapp/failed/route.ts`
- Create: `src/app/api/webhooks/kapso/project/route.ts`
- Modify: `src/app/api/webhooks/kapso/route.ts`
- Modify: `docs/13-estado-actual-y-backlog.md`

### Task 1: Persistence Model

**Files:**
- Modify: `neon/schema.sql`
- Modify: `src/lib/domain/types.ts`
- Create: `src/lib/persistence/onboarding-repository.ts`
- Test: `src/lib/persistence/onboarding-repository.test.ts`

- [ ] **Step 1: Add onboarding tables to `neon/schema.sql`**

Add these tables after `organization_members`:

```sql
create table if not exists paisanos.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'coordinator', 'viewer')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by text,
  token_hash text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);

create table if not exists paisanos.onboarding_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'blocked_support', 'ready_to_test', 'completed')),
  current_step integer not null default 1 check (current_step between 1 and 7),
  completed_steps integer[] not null default '{}',
  first_report_id uuid references paisanos.activity_reports(id) on delete set null,
  support_reason text,
  support_owner text,
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id)
);

create table if not exists paisanos.whatsapp_connections (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  provider text not null default 'kapso' check (provider in ('kapso')),
  status text not null default 'not_started'
    check (status in ('not_started', 'setup_link_created', 'connected', 'webhook_pending', 'blocked_support', 'failed')),
  setup_mode text not null check (setup_mode in ('existing_number', 'provision_new', 'support')),
  kapso_customer_id text,
  setup_link_id text,
  setup_link_url text,
  setup_link_expires_at timestamptz,
  phone_number_id text,
  display_phone_number text,
  business_account_id text,
  webhook_id text,
  last_error_code text,
  last_error_message text,
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, provider)
);

create table if not exists paisanos.onboarding_events (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  onboarding_session_id uuid references paisanos.onboarding_sessions(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

- [ ] **Step 2: Add indexes and update triggers**

Add indexes near the existing index block:

```sql
create index if not exists onboarding_sessions_status_idx on paisanos.onboarding_sessions(status);
create index if not exists whatsapp_connections_status_idx on paisanos.whatsapp_connections(status);
create index if not exists onboarding_events_org_created_idx on paisanos.onboarding_events(organization_id, created_at desc);
create index if not exists organization_invites_org_status_idx on paisanos.organization_invites(organization_id, status);
```

Add `organization_invites`, `onboarding_sessions`, and `whatsapp_connections` to
the `set_updated_at` trigger table array.

- [ ] **Step 3: Add domain types**

Append types to `src/lib/domain/types.ts`:

```ts
export type OnboardingStatus =
  | "in_progress"
  | "blocked_support"
  | "ready_to_test"
  | "completed";

export type OnboardingStepStatus = "pending" | "active" | "completed" | "blocked" | "skipped";

export type WhatsAppConnectionStatus =
  | "not_started"
  | "setup_link_created"
  | "connected"
  | "webhook_pending"
  | "blocked_support"
  | "failed";

export type WhatsAppSetupMode = "existing_number" | "provision_new" | "support";

export interface OnboardingSession {
  id: string;
  organizationId: string;
  status: OnboardingStatus;
  currentStep: number;
  completedSteps: number[];
  firstReportId: string | null;
  supportReason: string | null;
  supportOwner: string | null;
  createdByEmail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppConnection {
  id: string;
  organizationId: string;
  provider: "kapso";
  status: WhatsAppConnectionStatus;
  setupMode: WhatsAppSetupMode;
  phoneNumberId: string | null;
  displayPhoneNumber: string | null;
  setupLinkUrl: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  connectedAt: string | null;
}
```

- [ ] **Step 4: Implement repository methods**

Create `src/lib/persistence/onboarding-repository.ts` with methods:

- `createOrganizationWithSession(input)`
- `upsertWhatsAppConnection(input)`
- `recordWhatsAppConnected(input)`
- `saveOrganizationSettings(input)`
- `upsertContacts(input)`
- `upsertInvites(input)`
- `markStepComplete(input)`
- `markSupportBlocked(input)`
- `markReadyToTest(input)`
- `completeOnboarding(input)`
- `findOrganizationByPhoneNumberId(phoneNumberId)`
- `getOnboardingState(organizationId)`

- [ ] **Step 5: Test repository mapping**

Add mapper tests for timestamp/date conversion, completed step arrays, and phone
connection rows.

Run:

```bash
npm test -- src/lib/persistence/onboarding-repository.test.ts
```

Expected: repository mapper tests pass without requiring a live database.

### Task 2: Step Validation And Save Use Case

**Files:**
- Create: `src/lib/services/onboarding-validation.ts`
- Test: `src/lib/services/onboarding-validation.test.ts`
- Create: `src/lib/use-cases/save-onboarding-step.ts`
- Test: `src/lib/use-cases/save-onboarding-step.test.ts`

- [ ] **Step 1: Implement pure validation**

Create validators:

- `validateOrganizationStep`
- `validateWhatsAppStep`
- `validateCoordinatorsStep`
- `validateProgramsLocationsStep`
- `validateContactsStep`
- `validateInviteStep`

Validation messages must match the spec copy. Use `normalizePhone` from the
existing contacts repository for phone normalization.

- [ ] **Step 2: Cover validation edge cases**

Add tests for:

- duplicate emails
- missing owner/admin
- invalid phone rows
- duplicate phones
- empty programs
- `Sin sede fija`
- expired setup link

Run:

```bash
npm test -- src/lib/services/onboarding-validation.test.ts
```

Expected: all validation tests pass.

- [ ] **Step 3: Implement `saveOnboardingStep`**

The use case should:

1. Validate the step payload.
2. Call the repository method for that step.
3. Record an onboarding event.
4. Mark the step complete or blocked.
5. Return the refreshed onboarding state.

Do not write database calls inside route handlers.

- [ ] **Step 4: Test use-case orchestration**

Use fake repositories to prove:

- Step 1 creates org/session.
- Step 2 support mode sets `blocked_support`.
- Step 4 writes settings only after validation.
- Step 5 dedupes contacts by normalized phone.

Run:

```bash
npm test -- src/lib/use-cases/save-onboarding-step.test.ts
```

Expected: use-case tests pass.

### Task 3: Kapso Platform Integration

**Files:**
- Modify: `src/lib/config/env.ts`
- Create: `src/lib/services/kapso-platform.ts`
- Test: `src/lib/services/kapso-platform.test.ts`
- Create: `src/app/onboarding/whatsapp/success/route.ts`
- Create: `src/app/onboarding/whatsapp/failed/route.ts`
- Create: `src/app/api/webhooks/kapso/project/route.ts`

- [ ] **Step 1: Add platform env parser**

Add a `getKapsoPlatformEnv` function that requires `KAPSO_API_KEY` and
`NEXT_PUBLIC_APP_URL`, but does not require `KAPSO_PHONE_NUMBER_ID`.

- [ ] **Step 2: Implement Kapso Platform client**

Create methods:

- `createKapsoCustomer({ organizationId, name })`
- `createSetupLink({ customerId, mode })`
- `createPhoneWebhook({ phoneNumberId, url, secret })`
- `mapSetupFailure(errorCode)`

Use `fetch`; do not add a dependency.

- [ ] **Step 3: Test request shape and error mapping**

Use mocked `fetch` to assert:

- customer creation uses `/platform/v1/customers`
- setup links include success/failure redirect URLs
- `existing_number` maps to `allowed_connection_types: ["coexistence"]`
- `provision_new` sets `provision_phone_number: true`
- failure codes map to Spanish human copy

Run:

```bash
npm test -- src/lib/services/kapso-platform.test.ts
```

Expected: all platform client tests pass.

- [ ] **Step 4: Add success/failure routes**

`/onboarding/whatsapp/success` should read `setup_link_id`, `status`,
`phone_number_id`, `business_account_id`, and `display_phone_number`, update
`whatsapp_connections`, and redirect back to `/onboarding`.

`/onboarding/whatsapp/failed` should record the error code, set a human message,
and redirect back to `/onboarding`.

- [ ] **Step 5: Add project webhook route**

`/api/webhooks/kapso/project` should receive `whatsapp.phone_number.created`,
verify the project webhook signature, update the matching connection, and record
an onboarding event.

### Task 4: Wizard UI And Server Actions

**Files:**
- Create: `src/app/onboarding/page.tsx`
- Create: `src/app/onboarding/actions.ts`
- Create: `src/components/onboarding/onboarding-wizard.tsx`
- Create: `src/components/onboarding/onboarding-stepper.tsx`
- Create: `src/components/onboarding/onboarding-errors.tsx`

- [ ] **Step 1: Build server route**

`src/app/onboarding/page.tsx` should load onboarding state and render the wizard.
If no session exists, render step 1.

- [ ] **Step 2: Build server actions**

Create actions:

- `saveOrganizationAction`
- `saveWhatsAppAction`
- `saveCoordinatorsAction`
- `saveProgramsLocationsAction`
- `saveContactsAction`
- `verifyFirstMessageAction`
- `saveInvitesAction`

Each action calls a use-case and returns a serializable error/success state.

- [ ] **Step 3: Build wizard components**

Use the exact 7 steps from the spec:

1. `Empecemos por tu ONG`
2. `Conectar WhatsApp`
3. `Quien revisa los partes`
4. `Como nombran sus actividades`
5. `A quien puede reconocer Traza`
6. `Probemos el bot`
7. `Ya funciona`

Keep step components small; split into files if `onboarding-wizard.tsx` exceeds
300 lines.

- [ ] **Step 4: Add progress and blocked states**

Show `Paso N de 7`, completed checkmarks, and blocked support copy. Technical
details belong in a collapsible support section.

- [ ] **Step 5: Run UI verification**

Run:

```bash
npm run typecheck
npm run lint
```

Expected: typecheck and lint pass.

### Task 5: Real First-Message Gate

**Files:**
- Create: `src/lib/use-cases/verify-first-whatsapp-report.ts`
- Test: `src/lib/use-cases/verify-first-whatsapp-report.test.ts`
- Modify: `src/app/api/webhooks/kapso/route.ts`

- [ ] **Step 1: Implement first report verifier**

The verifier should require:

- WhatsApp connection status `connected`
- provider `kapso`
- newest `raw_messages` row for the organization after test start
- `processing_status = processed`
- linked `activity_reports` row

If processing failed, return the raw message error and keep onboarding incomplete.

- [ ] **Step 2: Test success and failure gates**

Add tests for:

- real processed report completes the gate
- internal provider does not complete onboarding
- failed raw message returns a visible error
- no new message returns a waiting state

Run:

```bash
npm test -- src/lib/use-cases/verify-first-whatsapp-report.test.ts
```

Expected: first-message gate tests pass.

- [ ] **Step 3: Resolve organization by phone number**

Modify `src/app/api/webhooks/kapso/route.ts` so inbound payloads with
`phone_number_id` resolve `organizationId` from `whatsapp_connections`.

Fallback to `DEMO_ORGANIZATION_ID` only when no phone number id exists, preserving
the current demo path.

- [ ] **Step 4: Verify existing ingest tests**

Run:

```bash
npm test -- src/lib/use-cases/ingest-message.test.ts src/lib/services/kapso-provider.test.ts
```

Expected: existing ingestion behavior still passes.

### Task 6: Dashboard Handoff And Docs

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Modify: `docs/13-estado-actual-y-backlog.md`

- [ ] **Step 1: Add onboarding handoff state**

If onboarding is incomplete for the active organization, show a compact banner on
`/dashboard` linking back to `/onboarding`. Do not block existing dashboard data.

- [ ] **Step 2: Update current-state docs**

Update `docs/13-estado-actual-y-backlog.md` with:

- onboarding wizard status
- WhatsApp setup-link support
- first real message gate
- remaining auth/template/retention gaps

- [ ] **Step 3: Run full verification**

Run:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Expected: all checks pass.

- [ ] **Step 4: Browser smoke**

Start the dev server and inspect:

- `/onboarding`
- `/dashboard`
- `/dashboard/reports`
- one created report detail page after a real or documented staging WhatsApp test

Expected:

- Wizard shows 7 steps.
- Technical setup details are not primary UI copy.
- Dashboard still loads existing Neon data.
- Onboarding cannot complete from an internal test message.

## Acceptance Checklist

- [ ] Wizard has exactly 7 visible steps.
- [ ] V1 works without touching `field_tasks` runtime code.
- [ ] Coordinator never sees env vars or webhook IDs as required input.
- [ ] Kapso setup link path stores connection state.
- [ ] Support path stores a blocker instead of pretending WhatsApp is connected.
- [ ] Contact import writes real `contacts` rows.
- [ ] Programs and sedes save into `organizations.settings`.
- [ ] Real Kapso inbound message maps to the right organization.
- [ ] First processed WhatsApp report marks onboarding complete.
- [ ] Internal tester messages do not mark onboarding complete.
- [ ] Existing dashboard/report tests still pass.
