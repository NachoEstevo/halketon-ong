import "server-only";

import type {
  Contact,
  OnboardingSession,
  OnboardingState,
  WhatsAppConnection,
  WhatsAppSetupMode
} from "@/lib/domain/types";
import { createDatabaseClient, type DatabaseClient } from "@/lib/database/client";
import {
  mapContactRow,
  normalizePhone,
  type ContactRow
} from "@/lib/persistence/contacts-repository";

const schema = "paisanos";

export type OnboardingSessionRow = {
  id: string;
  organization_id: string;
  status: OnboardingSession["status"];
  current_step: number;
  completed_steps: number[];
  first_report_id: string | null;
  support_reason: string | null;
  support_owner: string | null;
  created_by_email: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

export type WhatsAppConnectionRow = {
  id: string;
  organization_id: string;
  provider: "kapso";
  status: WhatsAppConnection["status"];
  setup_mode: WhatsAppSetupMode;
  kapso_customer_id: string | null;
  setup_link_id: string | null;
  setup_link_url: string | null;
  setup_link_expires_at: string | Date | null;
  phone_number_id: string | null;
  display_phone_number: string | null;
  business_account_id: string | null;
  webhook_id: string | null;
  last_error_code: string | null;
  last_error_message: string | null;
  connected_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

interface CreateOrganizationInput {
  organizationId: string;
  organizationName: string;
  ownerEmail: string;
  ownerName?: string | null;
  country: string;
  timezone: string;
}

interface UpsertConnectionInput {
  organizationId: string;
  setupMode: WhatsAppSetupMode;
  status: WhatsAppConnection["status"];
  kapsoCustomerId?: string | null;
  setupLinkId?: string | null;
  setupLinkUrl?: string | null;
  setupLinkExpiresAt?: string | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
}

interface ConnectedInput {
  organizationId: string;
  setupLinkId?: string | null;
  phoneNumberId: string;
  displayPhoneNumber?: string | null;
  businessAccountId?: string | null;
  webhookId?: string | null;
}

function requireRow<T>(rows: T[], context: string): T {
  const [row] = rows;
  if (!row) throw new Error(`${context}: Postgres returned no rows.`);
  return row;
}

export function createOnboardingRepository(
  client: DatabaseClient = createDatabaseClient()
) {
  return {
    async createOrganizationWithSession(input: CreateOrganizationInput) {
      await client.query(
        `insert into ${schema}.organizations (id, name, settings)
          values ($1, $2, $3::jsonb)
          on conflict (id) do update
          set name = excluded.name,
              settings = ${schema}.organizations.settings || excluded.settings,
              updated_at = now()`,
        [
          input.organizationId,
          input.organizationName.trim(),
          JSON.stringify({
            country: input.country,
            timezone: input.timezone,
            privacy_acknowledged: true
          })
        ]
      );
      await client.query(
        `insert into ${schema}.organization_members (
          organization_id, user_id, email, role
        ) values ($1, $2, $2, 'owner')
        on conflict (organization_id, user_id) do update set role = 'owner'`,
        [input.organizationId, input.ownerEmail.toLowerCase()]
      );
      const rows = await client.query<OnboardingSessionRow>(
        `insert into ${schema}.onboarding_sessions (
          organization_id, current_step, completed_steps, created_by_email
        ) values ($1, 2, array[1], $2)
        on conflict (organization_id) do update
        set current_step = greatest(${schema}.onboarding_sessions.current_step, 2),
            completed_steps = case
              when 1 = any(${schema}.onboarding_sessions.completed_steps)
              then ${schema}.onboarding_sessions.completed_steps
              else ${schema}.onboarding_sessions.completed_steps || 1
            end,
            created_by_email = coalesce(${schema}.onboarding_sessions.created_by_email, excluded.created_by_email),
            updated_at = now()
        returning *`,
        [input.organizationId, input.ownerEmail.toLowerCase()]
      );
      await this.recordEvent(input.organizationId, "organization.created", {
        ownerName: input.ownerName ?? null
      });
      return mapOnboardingSessionRow(requireRow(rows, "create onboarding session"));
    },

    async upsertWhatsAppConnection(input: UpsertConnectionInput) {
      const rows = await client.query<WhatsAppConnectionRow>(
        `insert into ${schema}.whatsapp_connections (
          organization_id, setup_mode, status, kapso_customer_id,
          setup_link_id, setup_link_url, setup_link_expires_at,
          last_error_code, last_error_message
        ) values ($1, $2, $3, $4, $5, $6, $7::timestamptz, $8, $9)
        on conflict (organization_id, provider) do update
        set setup_mode = excluded.setup_mode,
            status = excluded.status,
            kapso_customer_id = coalesce(excluded.kapso_customer_id, ${schema}.whatsapp_connections.kapso_customer_id),
            setup_link_id = excluded.setup_link_id,
            setup_link_url = excluded.setup_link_url,
            setup_link_expires_at = excluded.setup_link_expires_at,
            last_error_code = excluded.last_error_code,
            last_error_message = excluded.last_error_message,
            updated_at = now()
        returning *`,
        [
          input.organizationId,
          input.setupMode,
          input.status,
          input.kapsoCustomerId ?? null,
          input.setupLinkId ?? null,
          input.setupLinkUrl ?? null,
          input.setupLinkExpiresAt ?? null,
          input.lastErrorCode ?? null,
          input.lastErrorMessage ?? null
        ]
      );
      return mapWhatsAppConnectionRow(requireRow(rows, "upsert WhatsApp connection"));
    },

    async recordWhatsAppConnected(input: ConnectedInput) {
      const rows = await client.query<WhatsAppConnectionRow>(
        `update ${schema}.whatsapp_connections
          set status = 'connected',
              setup_link_id = coalesce($2, setup_link_id),
              phone_number_id = $3,
              display_phone_number = $4,
              business_account_id = $5,
              webhook_id = coalesce($6, webhook_id),
              connected_at = now(),
              last_error_code = null,
              last_error_message = null,
              updated_at = now()
          where organization_id = $1 and provider = 'kapso'
          returning *`,
        [
          input.organizationId,
          input.setupLinkId ?? null,
          input.phoneNumberId,
          input.displayPhoneNumber ?? null,
          input.businessAccountId ?? null,
          input.webhookId ?? null
        ]
      );
      const connection = mapWhatsAppConnectionRow(
        requireRow(rows, "record WhatsApp connected")
      );
      await client.query(
        `update ${schema}.organizations
          set whatsapp_number = coalesce($2, whatsapp_number), updated_at = now()
          where id = $1`,
        [input.organizationId, input.displayPhoneNumber ?? null]
      );
      return connection;
    },

    async saveOrganizationSettings(organizationId: string, settings: unknown) {
      await client.query(
        `update ${schema}.organizations
          set settings = settings || $2::jsonb, updated_at = now()
          where id = $1`,
        [organizationId, JSON.stringify(settings)]
      );
      return this.markStepComplete(organizationId, 4, 5);
    },

    async upsertContacts(organizationId: string, contacts: Array<{
      name: string | null;
      phone: string;
      role: string;
    }>): Promise<Contact[]> {
      const saved: Contact[] = [];
      for (const contact of contacts) {
        const phone = normalizePhone(contact.phone);
        if (!phone) continue;
        const existing = await findContactByPhone(client, organizationId, phone);
        const rows = existing
          ? await client.query<ContactRow>(
              `update ${schema}.contacts
                set name = coalesce($2, name), role = $3, status = 'active',
                    updated_at = now()
                where id = $1::uuid
                returning *`,
              [existing.id, contact.name, contact.role]
            )
          : await client.query<ContactRow>(
              `insert into ${schema}.contacts (
                organization_id, name, phone, role, status
              ) values ($1, $2, $3, $4, 'active')
              returning *`,
              [organizationId, contact.name, phone, contact.role]
            );
        saved.push(mapContactRow(requireRow(rows, "upsert contact")));
      }
      return saved;
    },

    async upsertInvites(organizationId: string, invites: Array<{
      email: string;
      role: "owner" | "admin" | "coordinator" | "viewer";
      invitedBy?: string | null;
    }>) {
      for (const invite of invites) {
        await client.query(
          `insert into ${schema}.organization_invites (
            organization_id, email, role, invited_by, status
          ) values ($1, $2, $3, $4, 'pending')
          on conflict (organization_id, email) do update
          set role = excluded.role,
              invited_by = excluded.invited_by,
              status = 'pending',
              updated_at = now()`,
          [
            organizationId,
            invite.email.toLowerCase(),
            invite.role,
            invite.invitedBy ?? null
          ]
        );
      }
      return this.markStepComplete(organizationId, 3, 4);
    },

    async markStepComplete(organizationId: string, step: number, nextStep = step + 1) {
      const rows = await client.query<OnboardingSessionRow>(
        `update ${schema}.onboarding_sessions
          set current_step = greatest(current_step, $3),
              completed_steps = case
                when $2 = any(completed_steps) then completed_steps
                else completed_steps || $2
              end,
              updated_at = now()
          where organization_id = $1
          returning *`,
        [organizationId, step, nextStep]
      );
      return mapOnboardingSessionRow(requireRow(rows, "mark onboarding step complete"));
    },

    async markSupportBlocked(
      organizationId: string,
      reason: string,
      owner?: string | null
    ) {
      const rows = await client.query<OnboardingSessionRow>(
        `update ${schema}.onboarding_sessions
          set status = 'blocked_support',
              support_reason = $2,
              support_owner = $3,
              updated_at = now()
          where organization_id = $1
          returning *`,
        [organizationId, reason, owner ?? null]
      );
      return mapOnboardingSessionRow(requireRow(rows, "mark support blocked"));
    },

    async markReadyToTest(organizationId: string) {
      const rows = await client.query<OnboardingSessionRow>(
        `update ${schema}.onboarding_sessions
          set status = 'ready_to_test', current_step = greatest(current_step, 6),
              updated_at = now()
          where organization_id = $1
          returning *`,
        [organizationId]
      );
      return mapOnboardingSessionRow(requireRow(rows, "mark ready to test"));
    },

    async completeOnboarding(organizationId: string, firstReportId: string) {
      const rows = await client.query<OnboardingSessionRow>(
        `update ${schema}.onboarding_sessions
          set status = 'completed',
              current_step = 7,
              completed_steps = array[1,2,3,4,5,6,7],
              first_report_id = $2::uuid,
              updated_at = now()
          where organization_id = $1
          returning *`,
        [organizationId, firstReportId]
      );
      return mapOnboardingSessionRow(requireRow(rows, "complete onboarding"));
    },

    async findOrganizationByPhoneNumberId(phoneNumberId: string) {
      const rows = await client.query<{ organization_id: string }>(
        `select organization_id
          from ${schema}.whatsapp_connections
          where provider = 'kapso'
            and phone_number_id = $1
            and status in ('connected', 'webhook_pending')
          limit 1`,
        [phoneNumberId]
      );
      return rows[0]?.organization_id ?? null;
    },

    async findOrganizationBySetupLinkId(setupLinkId: string) {
      const rows = await client.query<{ organization_id: string }>(
        `select organization_id
          from ${schema}.whatsapp_connections
          where provider = 'kapso'
            and setup_link_id = $1
          limit 1`,
        [setupLinkId]
      );
      return rows[0]?.organization_id ?? null;
    },

    async findOrganizationByKapsoCustomerId(kapsoCustomerId: string) {
      const rows = await client.query<{ organization_id: string }>(
        `select organization_id
          from ${schema}.whatsapp_connections
          where provider = 'kapso'
            and kapso_customer_id = $1
          limit 1`,
        [kapsoCustomerId]
      );
      return rows[0]?.organization_id ?? null;
    },

    async getOnboardingState(organizationId: string): Promise<OnboardingState> {
      const [sessionRows, connectionRows] = await Promise.all([
        client.query<OnboardingSessionRow>(
          `select * from ${schema}.onboarding_sessions where organization_id = $1`,
          [organizationId]
        ),
        client.query<WhatsAppConnectionRow>(
          `select * from ${schema}.whatsapp_connections
            where organization_id = $1 and provider = 'kapso'`,
          [organizationId]
        )
      ]);
      return {
        session: sessionRows[0] ? mapOnboardingSessionRow(sessionRows[0]) : null,
        whatsappConnection: connectionRows[0]
          ? mapWhatsAppConnectionRow(connectionRows[0])
          : null
      };
    },

    async recordEvent(
      organizationId: string,
      eventType: string,
      payload: unknown = {}
    ) {
      await client.query(
        `insert into ${schema}.onboarding_events (
          organization_id, event_type, payload
        ) values ($1, $2, $3::jsonb)`,
        [organizationId, eventType, JSON.stringify(payload)]
      );
    }
  };
}

export function mapOnboardingSessionRow(
  row: OnboardingSessionRow
): OnboardingSession {
  return {
    id: row.id,
    organizationId: row.organization_id,
    status: row.status,
    currentStep: row.current_step,
    completedSteps: row.completed_steps,
    firstReportId: row.first_report_id,
    supportReason: row.support_reason,
    supportOwner: row.support_owner,
    createdByEmail: row.created_by_email,
    createdAt: timestampString(row.created_at) ?? "",
    updatedAt: timestampString(row.updated_at) ?? ""
  };
}

export function mapWhatsAppConnectionRow(
  row: WhatsAppConnectionRow
): WhatsAppConnection {
  return {
    id: row.id,
    organizationId: row.organization_id,
    provider: row.provider,
    status: row.status,
    setupMode: row.setup_mode,
    phoneNumberId: row.phone_number_id,
    displayPhoneNumber: row.display_phone_number,
    setupLinkUrl: row.setup_link_url,
    lastErrorCode: row.last_error_code,
    lastErrorMessage: row.last_error_message,
    connectedAt: timestampString(row.connected_at)
  };
}

async function findContactByPhone(
  client: DatabaseClient,
  organizationId: string,
  phone: string
) {
  const rows = await client.query<ContactRow>(
    `select *
      from ${schema}.contacts
      where organization_id = $1
        and regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = $2
      limit 1`,
    [organizationId, phone]
  );
  return rows[0] ? mapContactRow(rows[0]) : null;
}

function timestampString(value: string | Date | null) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}
