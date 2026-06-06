import "server-only";

import type { Contact } from "@/lib/domain/types";
import { createDatabaseClient, type DatabaseClient } from "@/lib/database/client";

const schema = "paisanos";

export type ContactRow = {
  id: string;
  organization_id: string;
  external_id: string | null;
  name: string | null;
  phone: string | null;
  role: string;
  status: Contact["status"];
  created_at: string | Date;
  updated_at: string | Date;
};

interface CreateContactInput {
  organizationId: string;
  name: string;
  phone: string;
  role?: string;
}

function requireRow<T>(rows: T[], context: string): T {
  const [row] = rows;

  if (!row) {
    throw new Error(`${context}: Postgres returned no rows.`);
  }

  return row;
}

export function createContactsRepository(
  client: DatabaseClient = createDatabaseClient()
) {
  return {
    async listActiveVolunteers(organizationId: string) {
      const rows = await client.query<ContactRow>(
        `select *
          from ${schema}.contacts
          where organization_id = $1
            and status = 'active'
            and role = 'volunteer'
          order by name asc nulls last, phone asc nulls last`,
        [organizationId]
      );

      return rows.map(mapContactRow);
    },

    async findActiveByPhone(organizationId: string, phone: string | null) {
      const normalizedPhone = normalizePhone(phone);

      if (!normalizedPhone) {
        return null;
      }

      const rows = await client.query<ContactRow>(
        `select *
          from ${schema}.contacts
          where organization_id = $1
            and status = 'active'
            and regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') = $2
          order by updated_at desc
          limit 1`,
        [organizationId, normalizedPhone]
      );

      return rows[0] ? mapContactRow(rows[0]) : null;
    },

    async getContact(contactId: string) {
      const rows = await client.query<ContactRow>(
        `select *
          from ${schema}.contacts
          where id = $1::uuid`,
        [contactId]
      );

      return mapContactRow(requireRow(rows, "get contact"));
    },

    async createContact(input: CreateContactInput) {
      const rows = await client.query<ContactRow>(
        `insert into ${schema}.contacts (
          organization_id, name, phone, role, status
        ) values ($1, $2, $3, $4, 'active')
        returning *`,
        [
          input.organizationId,
          input.name.trim(),
          normalizePhone(input.phone),
          input.role ?? "volunteer"
        ]
      );

      return mapContactRow(requireRow(rows, "create contact"));
    }
  };
}

export function mapContactRow(row: ContactRow): Contact {
  return {
    id: row.id,
    organizationId: row.organization_id,
    externalId: row.external_id,
    name: row.name,
    phone: row.phone,
    role: row.role,
    status: row.status,
    createdAt: timestampString(row.created_at),
    updatedAt: timestampString(row.updated_at)
  };
}

export function normalizePhone(phone: string | null | undefined) {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return digits.length > 0 ? digits : null;
}

function timestampString(value: string | Date) {
  return value instanceof Date ? value.toISOString() : value;
}
