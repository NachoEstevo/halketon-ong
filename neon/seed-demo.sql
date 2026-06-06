insert into paisanos.organizations (id, name, whatsapp_number, settings)
values (
  'org_demo',
  'Traza Demo',
  null,
  '{"demo": true, "source": "internal_seed"}'::jsonb
)
on conflict (id) do update
set name = excluded.name,
    settings = excluded.settings,
    updated_at = now();

insert into paisanos.contacts (
  id,
  organization_id,
  name,
  phone,
  role,
  status
)
values
  (
    '00000000-0000-0000-0000-000000000301',
    'org_demo',
    'Ana Voluntaria',
    '541100000001',
    'volunteer',
    'active'
  ),
  (
    '00000000-0000-0000-0000-000000000302',
    'org_demo',
    'Nacho Estevo',
    '541136326812',
    'volunteer',
    'active'
  )
on conflict (id) do update
set name = excluded.name,
    phone = excluded.phone,
    role = excluded.role,
    status = excluded.status,
    updated_at = now();

with raw as (
  insert into paisanos.raw_messages (
    id,
    organization_id,
    provider,
    provider_message_id,
    sender_external_id,
    message_type,
    text,
    raw_payload,
    received_at,
    processing_status
  )
  values
    (
      '00000000-0000-0000-0000-000000000101',
      'org_demo',
      'internal',
      'internal_seed_001',
      'voluntaria_san_martin',
      'text',
      'Jornada en San Martin. Asistieron 34 personas y entregamos 28 kits. Quedaron pendientes 6 familias para seguimiento.',
      '{"source": "internal_seed", "demo": true}'::jsonb,
      '2026-06-05T18:30:00Z',
      'processed'
    ),
    (
      '00000000-0000-0000-0000-000000000102',
      'org_demo',
      'internal',
      'internal_seed_002',
      'coordinador_merendero',
      'text',
      'Merendero de Junio: vinieron 22 chicos, faltan alimentos para la semana que viene. No anote cantidad de familias.',
      '{"source": "internal_seed", "demo": true}'::jsonb,
      '2026-06-06T14:10:00Z',
      'processed'
    )
  on conflict (provider, provider_message_id) where provider_message_id is not null
  do update set text = excluded.text, updated_at = now()
  returning id
)
insert into paisanos.activity_reports (
  id,
  organization_id,
  raw_message_id,
  status,
  confidence,
  date,
  location,
  program,
  activity_type,
  people_reached,
  families_reached,
  volunteers_count,
  items_delivered,
  missing_items,
  follow_ups,
  next_action,
  notes,
  sensitive_data_detected,
  missing_required_fields,
  validated_at,
  validated_by
)
values
  (
    '00000000-0000-0000-0000-000000000201',
    'org_demo',
    '00000000-0000-0000-0000-000000000101',
    'validated',
    0.92,
    '2026-06-05',
    'San Martin',
    'Asistencia territorial',
    'jornada',
    34,
    6,
    null,
    '[{"item":"kits","quantity":28,"estimated":false}]'::jsonb,
    '[]'::jsonb,
    '[{"description":"Visitar familias pendientes","quantity":6,"sensitive":false}]'::jsonb,
    'Coordinar segunda visita',
    'Registro seed interno para demo conectada a Neon.',
    false,
    '{}'::text[],
    now(),
    'internal_seed'
  ),
  (
    '00000000-0000-0000-0000-000000000202',
    'org_demo',
    '00000000-0000-0000-0000-000000000102',
    'incomplete',
    0.74,
    '2026-06-06',
    null,
    'Merendero',
    'entrega_alimentos',
    22,
    null,
    null,
    '[]'::jsonb,
    '[{"item":"alimentos","quantity":null,"estimated":true}]'::jsonb,
    '[{"description":"Confirmar cantidad de familias","quantity":1,"sensitive":false}]'::jsonb,
    'Preguntar cantidad de familias alcanzadas',
    'Falta sede y familias alcanzadas.',
    false,
    array['location', 'families_reached'],
    null,
    null
  )
on conflict (id) do update
set status = excluded.status,
    confidence = excluded.confidence,
    date = excluded.date,
    location = excluded.location,
    program = excluded.program,
    activity_type = excluded.activity_type,
    people_reached = excluded.people_reached,
    families_reached = excluded.families_reached,
    volunteers_count = excluded.volunteers_count,
    items_delivered = excluded.items_delivered,
    missing_items = excluded.missing_items,
    follow_ups = excluded.follow_ups,
    next_action = excluded.next_action,
    notes = excluded.notes,
    sensitive_data_detected = excluded.sensitive_data_detected,
    missing_required_fields = excluded.missing_required_fields,
    validated_at = excluded.validated_at,
    validated_by = excluded.validated_by,
    updated_at = now();

insert into paisanos.missing_field_questions (
  organization_id,
  activity_report_id,
  field,
  question_text,
  status
)
values
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000202',
    'location',
    'En que sede, barrio o lugar fue?',
    'pending'
  ),
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000202',
    'families_reached',
    'Cuantas familias alcanzaron aproximadamente?',
    'pending'
  )
on conflict (activity_report_id, field) do update
set question_text = excluded.question_text,
    status = excluded.status,
    updated_at = now();

insert into paisanos.follow_up_tasks (
  organization_id,
  activity_report_id,
  source_key,
  title,
  description,
  status
)
values
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000201',
    'follow-up:0:visitar-familias-pendientes',
    'Seguimiento: Visitar familias pendientes',
    '6 - Visitar familias pendientes',
    'open'
  ),
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000201',
    'next-action:0:coordinar-segunda-visita',
    'Proxima accion: Coordinar segunda visita',
    'Coordinar segunda visita',
    'open'
  ),
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000202',
    'follow-up:0:confirmar-cantidad-de-familias',
    'Seguimiento: Confirmar cantidad de familias',
    '1 - Confirmar cantidad de familias',
    'open'
  ),
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000202',
    'missing-item:0:alimentos',
    'Resolver faltante: alimentos',
    'Cantidad estimada. Falta alimentos.',
    'open'
  ),
  (
    'org_demo',
    '00000000-0000-0000-0000-000000000202',
    'next-action:0:preguntar-cantidad-de-familias-alcanzadas',
    'Proxima accion: Preguntar cantidad de familias alcanzadas',
    'Preguntar cantidad de familias alcanzadas',
    'open'
  )
on conflict (activity_report_id, source_key) do update
set title = excluded.title,
    description = excluded.description,
    status = excluded.status,
    updated_at = now();

insert into paisanos.field_tasks (
  id,
  organization_id,
  title,
  description,
  location_label,
  scheduled_start_at,
  status,
  priority,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000401',
  'org_demo',
  'Entrega de alimentos en Villa Hidalgo',
  'Llevar bolsones y registrar personas, familias, faltantes y seguimientos.',
  'Villa Hidalgo',
  '2026-06-06T16:00:00Z',
  'awaiting_check_in',
  'normal',
  'internal_seed'
)
on conflict (id) do update
set title = excluded.title,
    description = excluded.description,
    location_label = excluded.location_label,
    scheduled_start_at = excluded.scheduled_start_at,
    status = excluded.status,
    priority = excluded.priority,
    updated_at = now();

insert into paisanos.field_task_assignments (
  id,
  organization_id,
  field_task_id,
  contact_id,
  status,
  assignment_message
)
values (
  '00000000-0000-0000-0000-000000000501',
  'org_demo',
  '00000000-0000-0000-0000-000000000401',
  '00000000-0000-0000-0000-000000000302',
  'pending_check_in',
  'Entrega de alimentos en Villa Hidalgo. Registrar personas, familias, entregas, faltantes y seguimientos.'
)
on conflict (id) do update
set status = excluded.status,
    assignment_message = excluded.assignment_message,
    updated_at = now();
