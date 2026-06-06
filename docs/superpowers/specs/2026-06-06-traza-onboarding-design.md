# Traza Onboarding Design

## Decision

Traza should ship a **guided self-serve onboarding with assisted WhatsApp setup**.
The coordinator completes a 7-step wizard in the app. Traza creates the
organization, captures the minimum operational structure, connects WhatsApp
through Kapso when possible, and proves activation with one real WhatsApp
message becoming a real dashboard parte.

Recommended approach: **Option B, assisted self-serve**.

This is not a landing page. It is a setup flow inside the product.

## Current Product Context

Repo-backed facts:

- Traza is a Next.js App Router app backed by Neon Postgres.
- The current schema has `organizations`, `organization_members`, `contacts`,
  `raw_messages`, `activity_reports`, `missing_field_questions`,
  `follow_up_tasks`, `field_tasks`, and `audit_events`.
- The current webhook route parses Kapso payloads and sends each message to
  `ingestMessage`.
- Dashboard data reads existing Neon rows without requiring OpenAI or Kapso.
- Real ingestion still requires OpenAI and Kapso credentials.
- Auth/roles are still a critical gap before a sensitive pilot.
- The current branch contains separate `field-tasks` work. Onboarding must stay
  isolated from that implementation.

Kapso facts checked on 2026-06-06:

- Kapso Platform supports creating customers and setup links so each customer can
  connect their own WhatsApp Business account without sharing credentials:
  https://docs.kapso.ai/docs/platform/customer-guide
- Setup links support redirect URLs, connection type control, provisioning flags,
  and failure cases such as Facebook auth failure, phone verification failure,
  WABA limit, OAuth failure, expired link, and already-used link:
  https://docs.kapso.ai/docs/platform/setup-links
- Kapso connection detection can use both project webhooks and success redirects:
  https://docs.kapso.ai/docs/platform/detecting-whatsapp-connection
- Phone-number webhooks can be configured for `whatsapp.message.received`, and
  signatures must be verified:
  https://docs.kapso.ai/docs/platform/webhooks/overview

## Product Goal

An ONG coordinator without technical support should be able to:

1. Create the organization workspace.
2. Connect or request provisioning of WhatsApp.
3. Add coordinators.
4. Add volunteers and useful contacts.
5. Define basic programs and sedes.
6. Send one real WhatsApp message to the bot.
7. See the first parte in the dashboard and invite the rest of the team.

The key activation moment is:

```text
Mensaje real de WhatsApp -> RawMessage -> ActivityReport -> dashboard parte
```

If WhatsApp is not connected, Traza must not pretend activation happened.

## Minimum Setup

The minimum data needed to start is:

- Organization name.
- Country and timezone.
- One owner/coordinator identity.
- One connected WhatsApp number or an explicit support-pending connection.
- One program label.
- One sede/location label, or "sin sede fija".
- One volunteer/contact phone number for the real test.
- Retention/privacy defaults accepted by the coordinator.

This is enough for the dashboard to make sense because reports can be grouped by
program and sede, messages can be attributed to known contacts, and validation
can be audited against an organization.

## Approaches Considered

### Option A: Full Self-Serve Meta/Kapso Setup

The wizard fully automates Meta/Kapso setup, phone provisioning, webhooks, health
checks, and first-message test.

Tradeoffs:

- Lowest support load after it works.
- Best long-term SaaS posture.
- Highest implementation and failure complexity.
- Risky for LatAm NGOs because Facebook login, business account access, phone
  verification, display-name approval, and existing WhatsApp numbers can block
  non-technical users.

Verdict: too brittle for V1.

### Option B: Assisted Self-Serve With Kapso Setup Links

The ONG completes simple product setup in Traza. Kapso setup links automate the
WhatsApp connection where possible. When Meta/Kapso needs human handling, the
wizard creates a support state with clear next steps instead of asking for
secrets or technical configuration.

Tradeoffs:

- Real, pilot-ready path without faking E2E.
- Most setup remains self-serve.
- Support is needed for edge cases and country/number limitations.
- Requires explicit onboarding status states.

Verdict: recommended V1.

### Option C: Concierge-First Internal Setup

Traza staff configure everything for each ONG, then invite the coordinator after
the first successful message.

Tradeoffs:

- Fastest path for first pilots.
- Lowest cognitive load for the ONG.
- Does not prove self-serve onboarding.
- Operationally expensive and harder to scale.

Verdict: useful fallback, not the primary product design.

## V1 Scope

Included:

- One guided wizard, maximum 7 steps.
- Draft persistence after every step.
- One organization workspace per onboarding session.
- Kapso customer/setup-link creation when platform credentials are available.
- Success/failure redirect handling for WhatsApp setup.
- Project/phone webhook connection status recording.
- Manual support handoff for WhatsApp cases that cannot be automated.
- Coordinator/member capture.
- Contact import by small CSV or manual rows.
- Program/sede setup stored as organization settings.
- Real WhatsApp test gate before marking onboarding complete.
- Dashboard handoff to the created parte.

Excluded from V1:

- Public open signup without an invite or auth boundary.
- Advanced multi-organization administration.
- Normalized program and sede tables.
- Approved WhatsApp templates.
- Proactive WhatsApp broadcasts.
- Donor/fundraising CRM.
- Beneficiary database.
- Field-task workflow changes.

## Phase 2

- Full auth provider and role policies.
- Normalized `organization_programs` and `organization_locations`.
- Template creation, approval tracking, and proactive reminders.
- WhatsApp health dashboard with delivery/status history.
- Larger contact imports with dedupe review.
- Google Sheets sync.
- Admin analytics for onboarding drop-off.
- Self-serve retention controls and audio deletion workflow.
- Support console for failed Kapso/Meta setup.

## Wizard

### Step 1: Crear tu organizacion

UI title: `Empecemos por tu ONG`

UI body: `Usamos estos datos para crear tu espacio de trabajo. No hace falta configurar nada tecnico ahora.`

Primary action: `Crear espacio`

Data required:

- `organization_name`
- `country`
- `timezone`
- `owner_name`
- `owner_email`
- `privacy_acknowledged`

Validation:

- Organization name between 3 and 80 characters.
- Owner email valid.
- Country and timezone selected.
- Privacy acknowledgement checked.
- Organization slug/id not already used.

Success state:

- `organizations` row created.
- Owner recorded as member or pending invite.
- Onboarding session created with step 1 complete.

Error states:

- `Ese nombre ya existe. Probemos con el nombre legal o una sigla.`
- `Necesitamos un email valido para invitar al primer coordinador.`
- `No pudimos guardar la organizacion. Reintentemos en unos minutos.`

Tables/models:

- `organizations`
- `organization_members`
- New `onboarding_sessions`
- New `onboarding_events`
- `audit_events`

### Step 2: Conectar WhatsApp

UI title: `Conectar WhatsApp`

UI body: `Traza necesita un numero de WhatsApp para recibir partes. Si ya tienen un WhatsApp Business, podemos intentar conectarlo. Si prefieren un numero nuevo, lo dejamos preparado.`

Options:

- `Conectar mi numero actual`
- `Provisionar un numero nuevo`
- `Necesito ayuda para elegir`

Primary action:

- Connected path: `Abrir conexion segura`
- Support path: `Pedir ayuda de configuracion`

Data required:

- `whatsapp_setup_mode`
- `display_name`
- `country`
- Optional `current_whatsapp_number`

Validation:

- Current number must be E.164-like after normalization.
- Setup link exists and is not expired.
- Success redirect includes `phone_number_id`.
- Phone-number webhook is registered for the connected phone.
- Webhook secret exists and signature verification is enabled.

What Kapso can automate in V1:

- Create a Kapso customer for the organization.
- Generate a setup link.
- Redirect the user after success/failure.
- Detect connected phone number by redirect and/or project webhook.
- Register phone-number webhooks for inbound messages.
- Send/receive messages through the connected phone number once connected.

What support should handle in V1:

- Facebook/Meta account confusion.
- Phone verification problems.
- Existing number already tied to another API setup.
- Display-name-only misconfiguration.
- Country/provisioning limitations.
- Business verification or WABA limit issues.
- Template questions.

Success state:

- WhatsApp connection status becomes `connected`.
- Organization `whatsapp_number` is set when known.
- Connection stores `phone_number_id`, display number, setup link id, and status.

Error states:

- `El link vencio. Generamos uno nuevo.`
- `La conexion se cancelo antes de terminar. Podes reintentarlo.`
- `No se pudo verificar el telefono. Te ayudamos a resolverlo.`
- `Se conecto un numero limitado de Meta. Hay que reiniciar la conexion.`
- `Kapso esta conectado, pero falta configurar el webhook de mensajes.`

Tables/models:

- New `whatsapp_connections`
- `organizations.whatsapp_number`
- `organizations.settings`
- `onboarding_sessions`
- `onboarding_events`

### Step 3: Cargar coordinadores

UI title: `Quien revisa los partes`

UI body: `Estas personas van a poder revisar, corregir y validar partes. No agregues voluntarios aca.`

Primary action: `Guardar coordinadores`

Data required:

- At least one coordinator email.
- Role per person: `admin`, `coordinator`, or `viewer`.

Validation:

- At least one `owner` or `admin`.
- Emails valid and deduped.
- Maximum 10 invitations in V1.
- No duplicate member for the same organization.

Success state:

- Current user/member marked as owner or admin.
- Other emails stored as pending invitations.

Error states:

- `Este email ya esta en el equipo.`
- `Necesitamos al menos una persona que pueda validar partes.`
- `La invitacion no se pudo crear. Guardamos el borrador.`

Tables/models:

- `organization_members`
- New `organization_invites`
- `onboarding_sessions`
- `audit_events`

### Step 4: Programas y sedes

UI title: `Como nombran sus actividades`

UI body: `Agrega los programas y sedes que usan todos los dias. Esto ayuda a ordenar el dashboard y a detectar datos faltantes.`

Primary action: `Guardar estructura`

Data required:

- At least one program.
- At least one sede/location or explicit `Sin sede fija`.

Suggested defaults:

- Programs: `Alimentos`, `Educacion`, `Salud`, `Acompanamiento`.
- Sedes: free text rows.

Validation:

- Program names between 2 and 60 characters.
- Location names between 2 and 80 characters.
- Deduplicate case-insensitively.
- Maximum 8 programs and 30 sedes in V1.

Success state:

- Program and location defaults saved in organization settings.
- Extractor/dashboard can use these labels as suggestions and filters.

Error states:

- `Agrega al menos un programa o usa "General".`
- `Agrega una sede o marca "Trabajamos sin sede fija".`
- `Hay nombres repetidos. Dejamos una sola version.`

Tables/models:

- `organizations.settings.programs`
- `organizations.settings.locations`
- `onboarding_sessions`
- `audit_events`

### Step 5: Voluntarios y contactos

UI title: `A quien puede reconocer Traza`

UI body: `Carguemos las personas que suelen mandar partes. No cargues datos de beneficiarios.`

Primary action: `Guardar contactos`

Data required:

- At least one contact with phone.
- Optional name.
- Role: `volunteer`, `coordinator`, `staff`, or `other`.

Input modes:

- Manual rows.
- Small CSV paste/upload with columns `name`, `phone`, `role`.

Validation:

- Phone normalized to digits/E.164-like format.
- Deduplicate by organization and normalized phone.
- Maximum 100 contacts in V1 onboarding import.
- Reject rows without a phone.

Success state:

- Contacts created or updated as active.
- One contact can be selected for the real WhatsApp test.

Error states:

- `No encontramos telefonos validos en la lista.`
- `Algunas filas estan repetidas. Las unificamos por telefono.`
- `Hay contactos sin nombre; se pueden usar igual si tienen telefono.`

Tables/models:

- `contacts`
- `onboarding_sessions`
- `onboarding_events`

### Step 6: Probar con un mensaje real

UI title: `Probemos el bot`

UI body: `Mandale este mensaje al numero de Traza desde WhatsApp. Cuando llegue, vamos a mostrar el parte creado.`

Suggested message:

```text
Terminamos la jornada en San Martin. Vinieron 34 personas, entregamos 28 kits, faltaron 6, hubo dos familias para seguimiento y volvemos el martes.
```

Primary action: `Ya mande el mensaje`

Data required:

- Connected WhatsApp phone number.
- Selected sender/contact.
- Real inbound message from WhatsApp.

Validation:

- WhatsApp connection status is `connected`.
- OpenAI config is present for extraction.
- Inbound webhook maps `phone_number_id` to the organization.
- A new `raw_messages` row is created with provider `kapso`.
- Processing status becomes `processed` or `failed`.
- A successful test requires an `activity_reports` row.

Success state:

- Show `Primer parte recibido`.
- Show source text, extracted location/program/activity/people, missing fields,
  and open tasks.
- Link to `/dashboard/reports/[id]`.

Error states:

- `Todavia no recibimos el mensaje. Revisa que lo mandaste al numero correcto.`
- `El webhook recibio el mensaje, pero la firma no fue valida.`
- `Recibimos el mensaje, pero falta OpenAI para extraer el parte.`
- `El mensaje llego duplicado. Mandemos uno nuevo para probar.`
- `No pudimos convertirlo en parte. Te mostramos el error para soporte.`

Tables/models:

- `raw_messages`
- `activity_reports`
- `missing_field_questions`
- `follow_up_tasks`
- `whatsapp_connections`
- `onboarding_sessions`

### Step 7: Ver primer parte e invitar equipo

UI title: `Ya funciona`

UI body: `Tu primer parte real ya esta en el dashboard. Desde ahora, los partes validados van a alimentar metricas y reportes.`

Primary actions:

- `Abrir dashboard`
- `Invitar equipo`

Data required:

- At least one real processed report or explicit support-pending status.
- Optional extra invite emails.

Validation:

- Onboarding can be marked `completed` only if the first real report exists.
- If WhatsApp is pending support, status becomes `blocked_support`, not complete.
- Invitations must be valid emails.

Success state:

- `onboarding_sessions.status = completed`.
- Dashboard becomes the default route.
- Team invitations are sent or stored as pending.

Error states:

- `Falta el primer mensaje real. Podemos dejarlo en soporte, pero no marcarlo como activo.`
- `Algunas invitaciones no se pudieron enviar. Quedaron guardadas para reintentar.`

Tables/models:

- `onboarding_sessions`
- `organization_invites`
- `organization_members`
- `audit_events`

## Progress And Error Model

Wizard progress should be explicit:

```text
not_started -> in_progress -> blocked_support -> ready_to_test -> completed
```

Step status:

```text
pending, active, completed, blocked, skipped
```

Rules:

- Save drafts after each step.
- Show `Paso N de 7`.
- Never hide blockers behind green success states.
- Support blockers should show owner, expected next action, and last update.
- Technical details can appear in a collapsible support section, not primary UI.

## Privacy And Permissions

V1 privacy defaults:

- Do not ask for beneficiary names.
- Contact import is for volunteers/staff only.
- Audio/media retention defaults to 30 days.
- Metrics use only validated reports.
- Sensitive records are flagged and excluded from aggregate narrative details.
- Onboarding is behind an invite/auth boundary, not public anonymous setup.

Permission stance:

- `owner`: manages setup, WhatsApp, members.
- `admin`: validates reports and manages contacts.
- `coordinator`: validates and handles tasks.
- `viewer`: reads dashboard and exports.

If full auth is not implemented yet, production pilot onboarding must remain
invite-token/internal until auth exists.

## Data Needed For Useful Dashboard

Minimum fields seeded by onboarding:

- `organization_id`
- `organization.name`
- `organization.whatsapp_number`
- `settings.programs`
- `settings.locations`
- `settings.timezone`
- `settings.retention.audio_days`
- Coordinator/member role.
- Contact phone numbers.

Fields produced by first message:

- `raw_messages.provider`
- `raw_messages.sender_phone`
- `raw_messages.processing_status`
- `activity_reports.status`
- `activity_reports.location`
- `activity_reports.program`
- `activity_reports.activity_type`
- `activity_reports.people_reached`
- `missing_field_questions`
- `follow_up_tasks`

## Acceptance Criteria

- Wizard has no more than 7 steps.
- Coordinator can complete non-technical setup without seeing env vars, webhook
  URLs, phone number IDs, or OpenAI model names.
- A real Kapso setup link can be generated when platform credentials exist.
- Failed WhatsApp setup shows human error copy and support state.
- A connected phone number maps inbound messages to the correct organization.
- The first real WhatsApp message creates `raw_messages` and `activity_reports`.
- Onboarding is not marked complete without a real report.
- Program/sede/contact setup improves dashboard grouping and validation.
- No runtime files related to `field_tasks` are changed by the onboarding work.
- Existing report intake and dashboard behavior continue to work.

## Pilot Checklist

- One ONG created in production Neon.
- One owner and one backup coordinator invited.
- WhatsApp number connected through Kapso or explicitly support-owned.
- Phone-number webhook registered and signature verified.
- One volunteer/contact sends a real text message.
- One audio message is tested if OpenAI transcription credentials exist.
- First parte appears in `/dashboard/reports`.
- Coordinator validates the parte.
- Metrics update only after validation.
- One follow-up task or missing-field question is visible if the message creates
  one.
- CSV export works for validated reports.
- Privacy defaults and audio retention are acknowledged.
- Support notes document the connected number, provider status, and remaining
  Meta/Kapso blockers without secrets.
