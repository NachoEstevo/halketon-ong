import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

import type { ExtractedActivityReport } from "@/lib/domain/types";
import { getOpenAIEnv } from "@/lib/config/env";

const reportItemSchema = z.object({
  item: z.string(),
  quantity: z.number().int().nonnegative().nullable(),
  estimated: z.boolean()
});

const followUpSchema = z.object({
  description: z.string(),
  quantity: z.number().int().nonnegative().nullable(),
  sensitive: z.boolean()
});

export const activityExtractionSchema = z.object({
  is_activity_report: z.boolean(),
  confidence: z.number().min(0).max(1),
  date: z.string().nullable(),
  location: z.string().nullable(),
  program: z.string().nullable(),
  activity_type: z.string().nullable(),
  people_reached: z.number().int().nonnegative().nullable(),
  families_reached: z.number().int().nonnegative().nullable(),
  volunteers_count: z.number().int().nonnegative().nullable(),
  items_delivered: z.array(reportItemSchema),
  missing_items: z.array(reportItemSchema),
  follow_ups: z.array(followUpSchema),
  next_action: z.string().nullable(),
  notes: z.string().nullable(),
  sensitive_data_detected: z.boolean(),
  missing_required_fields: z.array(z.string())
});

export function createOpenAIClient() {
  const env = getOpenAIEnv();

  return new OpenAI({
    apiKey: env.OPENAI_API_KEY
  });
}

export async function extractActivityReportWithOpenAI({
  text,
  client = createOpenAIClient()
}: {
  text: string;
  client?: OpenAI;
}): Promise<ExtractedActivityReport> {
  const env = getOpenAIEnv();
  const response = await client.responses.parse({
    model: env.OPENAI_EXTRACTION_MODEL,
    input: [
      {
        role: "developer",
        content: extractionInstructions
      },
      {
        role: "user",
        content: `Mensaje:\n${text}`
      }
    ],
    text: {
      format: zodTextFormat(
        activityExtractionSchema,
        "activity_report_extraction"
      )
    }
  });

  if (!response.output_parsed) {
    throw new Error("OpenAI extraction returned no parsed output.");
  }

  return response.output_parsed;
}

const extractionInstructions = `
Extrae informacion estructurada de un mensaje enviado por una persona de una ONG despues de una actividad.

Reglas:
- No inventes datos.
- Si un dato no aparece, devuelve null.
- Si hay cantidades aproximadas, marca estimated=true.
- Separa impacto, faltantes y seguimientos.
- Marca sensitive_data_detected=true si aparecen salud, menores, violencia, VIH, discapacidad, identidad de genero, migracion, situacion economica, datos legales, nombres completos, telefonos o direcciones.
- Usa missing_required_fields para el campo critico faltante mas importante entre activity_type, location, people_reached, families_reached, follow_ups.
- Devuelve todos los campos del schema.
`.trim();
