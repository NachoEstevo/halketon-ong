# Coordinator Field Dispatch Design

## Decision

Paisanos will add a coordinator dispatch workflow using **Option C: hybrid
check-in first**.

V1 only sends free-form WhatsApp assignment details after the volunteer messages
the bot. The model will still support approved WhatsApp templates in Phase 2,
but V1 does not depend on template approval.

This extends the current activity-report intake. It does not replace it.

## Product Thesis

Coordinators should plan field work and see completion evidence in the dashboard.
Volunteers should only need WhatsApp.

```text
Coordinator creates task -> volunteer checks in -> bot sends assignment ->
volunteer reports completion -> coordinator reviews
```

Paisanos must not invent task completion, volunteer presence, or impact metrics.
Metrics still update only after coordinator validation.

## Scope

Included in V1:

- Coordinator dashboard section for field tasks.
- Task creation with volunteer, place, schedule, instructions, and expected
  report checklist.
- Volunteer selection from persisted `contacts`.
- WhatsApp check-in detection from inbound messages.
- Matching check-ins to pending assignments.
- Assignment delivery inside the volunteer-initiated WhatsApp window.
- Completion report linking to the assignment and existing `activity_reports`.
- Coordinator review view with task status, check-in, report, and extracted data.
- Audit trail for field-task lifecycle changes.

Excluded from V1:

- Approved WhatsApp template creation/sending.
- Bulk broadcasts.
- Route optimization.
- Volunteer web/mobile app.
- Payroll, reimbursements, or attendance payments.
- Full auth/roles rollout beyond the current demo organization boundary.

Phase 2-ready:

- Proactive template notification, approval/delivery status tracking, and
  reminders when a volunteer has not checked in.

## Users

- **Coordinator:** creates tasks, assigns volunteers, monitors check-ins,
  reviews reports, and closes work.
- **Volunteer:** sends a greeting, arrival message, or location to the bot,
  receives the assignment, and later sends a text/audio/photo report.
- **Operator Paisanos:** routes, validates, and summarizes. It does not act as
  an autonomous dispatcher.

## WhatsApp Rules

V1 uses free-form WhatsApp messages only after an inbound volunteer message.

- A task can be created any time.
- A task can be assigned in the dashboard any time.
- Paisanos sends the detailed assignment only after volunteer check-in.
- If no window is open, the assignment remains `awaiting_check_in`.
- Phase 2 templates may open proactive notifications, but V1 must work without
  them.

## Information Architecture

Add a primary nav item: `Tareas de campo`.

Routes:

- `/dashboard/field-tasks`: task board for upcoming, awaiting check-in,
  in-progress, reported, unresolved, and closed work.
- `/dashboard/field-tasks/new`: create task form.
- `/dashboard/field-tasks/[id]`: field-task cockpit with assignment, volunteer,
  check-in timeline, WhatsApp delivery, completion report, linked activity
  report, and coordinator actions.
- `/dashboard`: adds a compact field-work panel for today's pending check-ins
  and reported tasks needing review.

No volunteer web route is required in V1.

## Data Model

### `field_tasks`

Planned unit of field work. Stores organization, title, description, location,
scheduled start/end, priority, creator, status, and timestamps.

Statuses:

```text
draft, ready, awaiting_check_in, checked_in, assigned, reporting,
reported, needs_review, closed, cancelled
```

### `field_task_assignments`

Connects a field task to a volunteer contact. Stores organization, task,
contact, assignment message, delivery metadata, status, and timestamps.

Statuses:

```text
pending_check_in, checked_in, assignment_sent, in_progress, reported,
needs_review, closed, cancelled
```

### `volunteer_check_ins`

Records the inbound message that opened the assignment window.

Check-in types: `greeting`, `arrival`, `location`, `manual`.

Match statuses: `matched`, `no_pending_assignment`, `ambiguous`, `late`.

### `field_task_reports`

Links completion messages to assignments and the existing report pipeline.

Statuses: `received`, `extracted`, `needs_validation`, `validated`, `rejected`.

## State Flow

Coordinator task:

```text
draft -> ready -> awaiting_check_in -> checked_in -> assigned -> reported -> closed
```

Volunteer assignment:

```text
pending_check_in -> checked_in -> assignment_sent -> in_progress -> reported
```

Review exceptions:

```text
no_pending_assignment -> needs_review
ambiguous -> needs_review
late -> needs_review
unprocessable_report -> needs_review
```

## WhatsApp Message Handling

Inbound messages pass through a field-task classifier before the current
activity-report extractor.

Classification order:

1. Match `sender_phone` to an active `contacts.phone`.
2. Find open field-task assignments for that contact and organization.
3. If the message looks like greeting, arrival, or location and one assignment
   is pending, create `volunteer_check_ins` and send the assignment.
4. If an assignment was already sent, treat the message as a completion report
   and pass it through the existing extraction pipeline.
5. If no field-task context matches, keep the current free-form report behavior.

## Bot Copy

Assignment after check-in:

```text
Hola {nombre}. Tarea asignada:
{titulo}
Lugar: {lugar}
Horario: {horario}

Cuando termines, mandame un audio o mensaje con lo que paso, cantidad de
personas/familias, entregas, faltantes y seguimientos.
```

No pending assignment:

```text
Hola. Recibi tu mensaje, pero no encontre una tarea pendiente para tu numero.
Le aviso al coordinador para revisar.
```

Completion confirmation:

```text
Registrado. Detecte: {resumen}. Queda pendiente de revision del coordinador.
```

## Coordinator Dashboard

Task board sections:

- Hoy: esperando check-in.
- En campo: assignment sent / in progress.
- Reportadas: report received, needs validation.
- Sin resolver: unmatched, ambiguous, late, failed delivery.
- Cerradas.

Each row shows task title, volunteer, location, scheduled time, status, last
WhatsApp event, linked report status, and primary action.

Task detail panels:

- Assignment brief.
- Volunteer/contact.
- Check-in timeline.
- WhatsApp messages and delivery status.
- Completion report.
- Extracted activity report.
- Coordinator actions.

Actions:

- Cancel task.
- Reassign volunteer.
- Manually match check-in.
- Link or unlink report.
- Retry assignment send while the WhatsApp window is open.
- Close task after review.

## Existing Flow Integration

When a field completion message arrives:

1. Create `raw_messages`.
2. Extract into `activity_reports`.
3. Create missing-field questions and follow-up tasks as today.
4. Create `field_task_reports` linking assignment to report.
5. Show the report in both field-task cockpit and normal report inbox.

The current free-form WhatsApp intake remains valid for messages without field
task context.

## Error Handling

- Unmatched check-in: store `matched_status = 'no_pending_assignment'`, send the
  short acknowledgement, and show it in coordinator dashboard.
- Ambiguous check-in: store `matched_status = 'ambiguous'`, do not send task
  details, and require manual resolution.
- Assignment send failure: keep assignment in `checked_in`, show delivery
  failure, and allow retry while the window is open.
- Completion extraction failure: keep raw message, mark task `needs_review`,
  and show source message plus processing error.

## Privacy And Safety

- Match by organization and phone number.
- Do not expose other volunteers' tasks over WhatsApp.
- Do not send sensitive beneficiary details unless the coordinator typed them
  into the task.
- Store lifecycle changes in `audit_events`.
- Keep impact metrics pending until coordinator validation.

## Testing Strategy

Unit tests:

- Check-in classifier.
- Assignment matching.
- State transitions.
- Assignment message builder.
- Completion report linker.

Integration tests:

- Assigned volunteer greeting sends assignment.
- Unknown volunteer greeting creates unmatched check-in.
- Completion report links to assignment and creates activity report.
- Dashboard repository lists tasks by status.

Manual production smoke:

- Create a volunteer contact.
- Create a field task for the real WhatsApp number.
- Send "hola" from WhatsApp.
- Confirm assignment is sent from the production number.
- Send completion report.
- Confirm Neon rows and dashboard update.

## Acceptance Criteria

- Coordinator can create a real field task assigned to a contact.
- Task appears as awaiting check-in.
- Volunteer inbound WhatsApp message opens the assignment flow.
- Paisanos sends assignment only after that inbound message.
- Completion report links to the field task.
- Existing free-form report intake still works.
- Coordinator dashboard shows task lifecycle and linked reports.
- No mocked metrics or fake volunteer data are used.
- V1 does not require approved WhatsApp templates.
- Phase 2 template reminders have a clear data-model path.
