create extension if not exists pgcrypto;

create schema if not exists paisanos;

create table if not exists paisanos.organizations (
  id text primary key,
  name text not null,
  whatsapp_number text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  user_id text not null,
  email text,
  role text not null check (role in ('owner', 'admin', 'coordinator', 'viewer')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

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

create table if not exists paisanos.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  external_id text,
  name text,
  phone text,
  role text not null default 'volunteer',
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.raw_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  contact_id uuid references paisanos.contacts(id) on delete set null,
  provider text not null check (provider in ('kapso', 'twilio', 'meta', 'internal')),
  provider_message_id text,
  sender_phone text,
  sender_external_id text,
  message_type text not null check (message_type in ('text', 'audio', 'image', 'location', 'unknown')),
  text text,
  transcription text,
  media_id text,
  media_url text,
  storage_path text,
  raw_payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'transcribing', 'transcribed', 'extracting', 'processed', 'failed', 'manual_review')),
  processing_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists raw_messages_provider_message_id_idx
  on paisanos.raw_messages(provider, provider_message_id)
  where provider_message_id is not null;

create table if not exists paisanos.activity_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  raw_message_id uuid not null unique references paisanos.raw_messages(id) on delete cascade,
  status text not null default 'pending_validation'
    check (status in ('pending_validation', 'incomplete', 'validated', 'discarded', 'duplicate', 'insufficient')),
  confidence numeric(4,3) not null check (confidence >= 0 and confidence <= 1),
  date date,
  location text,
  program text,
  activity_type text,
  people_reached integer check (people_reached is null or people_reached >= 0),
  families_reached integer check (families_reached is null or families_reached >= 0),
  volunteers_count integer check (volunteers_count is null or volunteers_count >= 0),
  items_delivered jsonb not null default '[]'::jsonb check (jsonb_typeof(items_delivered) = 'array'),
  missing_items jsonb not null default '[]'::jsonb check (jsonb_typeof(missing_items) = 'array'),
  follow_ups jsonb not null default '[]'::jsonb check (jsonb_typeof(follow_ups) = 'array'),
  next_action text,
  notes text,
  sensitive_data_detected boolean not null default false,
  missing_required_fields text[] not null default '{}',
  validated_at timestamptz,
  validated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.missing_field_questions (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  activity_report_id uuid not null references paisanos.activity_reports(id) on delete cascade,
  field text not null,
  question_text text not null,
  status text not null default 'pending' check (status in ('pending', 'answered', 'dismissed')),
  answer text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.follow_up_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  activity_report_id uuid not null references paisanos.activity_reports(id) on delete cascade,
  source_key text not null default 'manual',
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  due_date date,
  owner_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.field_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  title text not null,
  description text,
  location_label text,
  scheduled_start_at timestamptz,
  scheduled_end_at timestamptz,
  status text not null default 'awaiting_check_in'
    check (status in ('draft', 'ready', 'awaiting_check_in', 'checked_in', 'assigned', 'reporting', 'reported', 'needs_review', 'closed', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.field_task_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  field_task_id uuid not null references paisanos.field_tasks(id) on delete cascade,
  contact_id uuid not null references paisanos.contacts(id) on delete cascade,
  status text not null default 'pending_check_in'
    check (status in ('pending_check_in', 'checked_in', 'assignment_sent', 'in_progress', 'reported', 'needs_review', 'closed', 'cancelled')),
  assignment_message text,
  assigned_at timestamptz,
  delivered_at timestamptz,
  last_whatsapp_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists paisanos.volunteer_check_ins (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  contact_id uuid references paisanos.contacts(id) on delete set null,
  field_task_assignment_id uuid references paisanos.field_task_assignments(id) on delete set null,
  raw_message_id uuid references paisanos.raw_messages(id) on delete set null,
  check_in_type text not null check (check_in_type in ('greeting', 'arrival', 'location', 'manual')),
  matched_status text not null check (matched_status in ('matched', 'no_pending_assignment', 'ambiguous', 'late')),
  created_at timestamptz not null default now()
);

create table if not exists paisanos.field_task_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  field_task_assignment_id uuid not null references paisanos.field_task_assignments(id) on delete cascade,
  raw_message_id uuid references paisanos.raw_messages(id) on delete set null,
  activity_report_id uuid references paisanos.activity_reports(id) on delete set null,
  status text not null default 'needs_validation'
    check (status in ('received', 'extracted', 'needs_validation', 'validated', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table if exists paisanos.follow_up_tasks
  add column if not exists source_key text;

update paisanos.follow_up_tasks
set source_key = 'legacy:' || id::text
where source_key is null;

alter table if exists paisanos.follow_up_tasks
  alter column source_key set default 'manual',
  alter column source_key set not null;

create table if not exists paisanos.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null references paisanos.organizations(id) on delete cascade,
  actor_user_id text,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists contacts_org_idx on paisanos.contacts(organization_id);
create index if not exists raw_messages_org_received_idx on paisanos.raw_messages(organization_id, received_at desc);
create index if not exists reports_org_status_idx on paisanos.activity_reports(organization_id, status, created_at desc);
create index if not exists reports_org_validated_idx on paisanos.activity_reports(organization_id, validated_at desc)
  where status = 'validated';
create unique index if not exists missing_field_questions_report_field_idx
  on paisanos.missing_field_questions(activity_report_id, field);
create unique index if not exists follow_up_tasks_report_source_key_idx
  on paisanos.follow_up_tasks(activity_report_id, source_key);
create index if not exists follow_up_tasks_org_status_idx on paisanos.follow_up_tasks(organization_id, status);
create index if not exists field_tasks_org_status_idx on paisanos.field_tasks(organization_id, status, scheduled_start_at);
create index if not exists field_task_assignments_contact_status_idx on paisanos.field_task_assignments(organization_id, contact_id, status);
create index if not exists volunteer_check_ins_org_created_idx on paisanos.volunteer_check_ins(organization_id, created_at desc);
create index if not exists field_task_reports_assignment_idx on paisanos.field_task_reports(field_task_assignment_id, created_at desc);
create index if not exists onboarding_sessions_status_idx on paisanos.onboarding_sessions(status);
create index if not exists whatsapp_connections_status_idx on paisanos.whatsapp_connections(status);
create index if not exists onboarding_events_org_created_idx on paisanos.onboarding_events(organization_id, created_at desc);
create index if not exists organization_invites_org_status_idx on paisanos.organization_invites(organization_id, status);
create index if not exists audit_events_org_created_idx on paisanos.audit_events(organization_id, created_at desc);

create or replace function paisanos.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function paisanos.audit_activity_report_update()
returns trigger
language plpgsql
as $$
begin
  if to_jsonb(old) is distinct from to_jsonb(new) then
    insert into paisanos.audit_events (
      organization_id,
      actor_user_id,
      action,
      entity_type,
      entity_id,
      before_data,
      after_data
    )
    values (
      new.organization_id,
      nullif(current_setting('paisanos.actor_user_id', true), ''),
      'activity_report.update',
      'activity_report',
      new.id,
      to_jsonb(old),
      to_jsonb(new)
    );
  end if;

  return new;
end;
$$;

do $$
declare
  target_table text;
begin
  foreach target_table in array array[
    'organizations',
    'organization_invites',
    'contacts',
    'raw_messages',
    'activity_reports',
    'missing_field_questions',
    'follow_up_tasks',
    'field_tasks',
    'field_task_assignments',
    'field_task_reports',
    'onboarding_sessions',
    'whatsapp_connections'
  ]
  loop
    execute format('drop trigger if exists set_%I_updated_at on paisanos.%I', target_table, target_table);
    execute format(
      'create trigger set_%I_updated_at before update on paisanos.%I for each row execute function paisanos.set_updated_at()',
      target_table,
      target_table
    );
  end loop;
end;
$$;

drop trigger if exists audit_activity_report_update on paisanos.activity_reports;
create trigger audit_activity_report_update
  after update on paisanos.activity_reports
  for each row execute function paisanos.audit_activity_report_update();
