import { describe, expect, it } from "vitest";

import type { DatabaseClient } from "@/lib/database/client";
import { mapContactRow } from "@/lib/persistence/contacts-repository";
import { createFieldTasksRepository } from "@/lib/persistence/field-tasks-repository";
import {
  mapFieldTaskAssignmentRow,
  mapFieldTaskReportRow,
  mapFieldTaskRow,
  mapVolunteerCheckInRow
} from "@/lib/persistence/field-tasks-repository";

describe("field task persistence mappers", () => {
  it("maps contact rows without losing volunteer phone data", () => {
    const contact = mapContactRow({
      id: "contact-1",
      organization_id: "org_demo",
      external_id: null,
      name: "Ana Voluntaria",
      phone: "541100000001",
      role: "volunteer",
      status: "active",
      created_at: new Date("2026-06-06T10:00:00Z"),
      updated_at: new Date("2026-06-06T10:05:00Z")
    });

    expect(contact).toEqual({
      id: "contact-1",
      organizationId: "org_demo",
      externalId: null,
      name: "Ana Voluntaria",
      phone: "541100000001",
      role: "volunteer",
      status: "active",
      createdAt: "2026-06-06T10:00:00.000Z",
      updatedAt: "2026-06-06T10:05:00.000Z"
    });
  });

  it("maps field task lifecycle rows for dashboard use", () => {
    const task = mapFieldTaskRow({
      id: "task-1",
      organization_id: "org_demo",
      title: "Entrega de alimentos",
      description: "Llevar bolsones",
      location_label: "Villa Hidalgo",
      scheduled_start_at: new Date("2026-06-06T13:00:00Z"),
      scheduled_end_at: null,
      status: "awaiting_check_in",
      priority: "normal",
      created_by: "coordinator-demo",
      created_at: new Date("2026-06-06T10:00:00Z"),
      updated_at: new Date("2026-06-06T10:00:00Z")
    });

    expect(task).toMatchObject({
      id: "task-1",
      organizationId: "org_demo",
      title: "Entrega de alimentos",
      locationLabel: "Villa Hidalgo",
      scheduledStartAt: "2026-06-06T13:00:00.000Z",
      scheduledEndAt: null,
      status: "awaiting_check_in",
      priority: "normal"
    });
  });

  it("maps assignment, check-in, and linked report rows", () => {
    expect(
      mapFieldTaskAssignmentRow({
        id: "assignment-1",
        organization_id: "org_demo",
        field_task_id: "task-1",
        contact_id: "contact-1",
        status: "assignment_sent",
        assignment_message: "Tarea asignada",
        assigned_at: new Date("2026-06-06T13:10:00Z"),
        delivered_at: null,
        last_whatsapp_message_id: "wamid.assignment",
        created_at: new Date("2026-06-06T10:00:00Z"),
        updated_at: new Date("2026-06-06T13:10:00Z")
      })
    ).toMatchObject({
      id: "assignment-1",
      fieldTaskId: "task-1",
      contactId: "contact-1",
      status: "assignment_sent",
      lastWhatsappMessageId: "wamid.assignment"
    });

    expect(
      mapVolunteerCheckInRow({
        id: "check-in-1",
        organization_id: "org_demo",
        contact_id: "contact-1",
        field_task_assignment_id: "assignment-1",
        raw_message_id: "raw-1",
        check_in_type: "arrival",
        matched_status: "matched",
        created_at: new Date("2026-06-06T13:05:00Z")
      })
    ).toMatchObject({
      id: "check-in-1",
      checkInType: "arrival",
      matchedStatus: "matched"
    });

    expect(
      mapFieldTaskReportRow({
        id: "field-report-1",
        organization_id: "org_demo",
        field_task_assignment_id: "assignment-1",
        raw_message_id: "raw-2",
        activity_report_id: "report-1",
        status: "needs_validation",
        created_at: new Date("2026-06-06T15:00:00Z"),
        updated_at: new Date("2026-06-06T15:00:00Z")
      })
    ).toMatchObject({
      id: "field-report-1",
      activityReportId: "report-1",
      status: "needs_validation"
    });
  });

  it("writes audit events when assignment status changes", async () => {
    const queries: string[] = [];
    const client: DatabaseClient = {
      async query<T extends Record<string, unknown>>(queryText: string) {
        queries.push(queryText);
        if (queryText.includes("field_task_assignments")) {
          return [
            {
              id: "00000000-0000-0000-0000-000000000501",
              organization_id: "org_demo",
              field_task_id: "00000000-0000-0000-0000-000000000401",
              contact_id: "00000000-0000-0000-0000-000000000302",
              status: "closed",
              assignment_message: "Tarea",
              assigned_at: null,
              delivered_at: null,
              last_whatsapp_message_id: null,
              created_at: new Date("2026-06-06T10:00:00Z"),
              updated_at: new Date("2026-06-06T11:00:00Z")
            }
          ] as unknown as T[];
        }
        if (queryText.includes("field_tasks")) {
          return [
            {
              id: "00000000-0000-0000-0000-000000000401",
              organization_id: "org_demo",
              title: "Entrega",
              description: null,
              location_label: "Villa Hidalgo",
              scheduled_start_at: null,
              scheduled_end_at: null,
              status: "closed",
              priority: "normal",
              created_by: null,
              created_at: new Date("2026-06-06T10:00:00Z"),
              updated_at: new Date("2026-06-06T11:00:00Z")
            }
          ] as unknown as T[];
        }
        return [] as T[];
      }
    };

    await createFieldTasksRepository(client).updateAssignmentStatus(
      "00000000-0000-0000-0000-000000000501",
      "closed"
    );

    expect(queries.some((query) => query.includes("audit_events"))).toBe(true);
  });
});
