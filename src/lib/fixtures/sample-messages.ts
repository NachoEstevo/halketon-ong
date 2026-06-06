import type { ExtractedActivityReport } from "@/lib/domain/types";

type SampleScenario =
  | "food_distribution"
  | "education_workshop"
  | "sensitive_health_follow_up"
  | "insufficient_report"
  | "estimated_quantities";

export interface SampleMessage {
  scenario: SampleScenario;
  text: string;
  expectedExtraction: ExtractedActivityReport;
}

const emptyExtraction = {
  date: null,
  program: null,
  notes: null,
  missing_required_fields: []
};

export const sampleMessages: SampleMessage[] = [
  {
    scenario: "food_distribution",
    text: "Terminamos la jornada de alimentos en San Martin. Vinieron 34 personas. Entregamos 28 kits. Faltaron 6 y hay dos familias para seguimiento. Volvemos el martes.",
    expectedExtraction: {
      ...emptyExtraction,
      is_activity_report: true,
      confidence: 0.9,
      location: "San Martin",
      activity_type: "jornada de alimentos",
      people_reached: 34,
      families_reached: null,
      volunteers_count: null,
      items_delivered: [{ item: "kits", quantity: 28, estimated: false }],
      missing_items: [{ item: "kits", quantity: 6, estimated: false }],
      follow_ups: [
        {
          description: "Dos familias para seguimiento",
          quantity: 2,
          sensitive: false
        }
      ],
      next_action: "Volver el martes",
      sensitive_data_detected: false
    }
  },
  {
    scenario: "education_workshop",
    text: "Hoy hicimos taller de lectura en Moreno. Participaron 18 chicos y 5 voluntarios. Quedaron pendientes 3 carpetas.",
    expectedExtraction: {
      ...emptyExtraction,
      is_activity_report: true,
      confidence: 0.88,
      location: "Moreno",
      activity_type: "taller de lectura",
      people_reached: 18,
      families_reached: null,
      volunteers_count: 5,
      items_delivered: [],
      missing_items: [{ item: "carpetas", quantity: 3, estimated: false }],
      follow_ups: [],
      next_action: null,
      sensitive_data_detected: false
    }
  },
  {
    scenario: "sensitive_health_follow_up",
    text: "Se hizo visita a 12 familias. Cuatro necesitan volver a ser contactadas. Una pidio ayuda con medicacion.",
    expectedExtraction: {
      ...emptyExtraction,
      is_activity_report: true,
      confidence: 0.82,
      location: null,
      activity_type: "visita",
      people_reached: null,
      families_reached: 12,
      volunteers_count: null,
      items_delivered: [],
      missing_items: [],
      follow_ups: [
        {
          description: "Cuatro familias necesitan volver a ser contactadas",
          quantity: 4,
          sensitive: false
        },
        {
          description: "Una familia pidio ayuda con medicacion",
          quantity: 1,
          sensitive: true
        }
      ],
      next_action: null,
      sensitive_data_detected: true
    }
  },
  {
    scenario: "insufficient_report",
    text: "Todo ok en la sede, despues te cuento.",
    expectedExtraction: {
      ...emptyExtraction,
      is_activity_report: false,
      confidence: 0.2,
      location: null,
      activity_type: null,
      people_reached: null,
      families_reached: null,
      volunteers_count: null,
      items_delivered: [],
      missing_items: [],
      follow_ups: [],
      next_action: null,
      sensitive_data_detected: false,
      missing_required_fields: ["activity_type", "location", "people_reached"]
    }
  },
  {
    scenario: "estimated_quantities",
    text: "En el merendero de Villa Hidalgo servimos mas o menos 45 meriendas. Estuvimos 7 voluntarios y faltaron vasos descartables para la proxima.",
    expectedExtraction: {
      ...emptyExtraction,
      is_activity_report: true,
      confidence: 0.84,
      location: "Villa Hidalgo",
      activity_type: "merendero",
      people_reached: null,
      families_reached: null,
      volunteers_count: 7,
      items_delivered: [
        { item: "meriendas", quantity: 45, estimated: true }
      ],
      missing_items: [
        { item: "vasos descartables", quantity: null, estimated: false }
      ],
      follow_ups: [],
      next_action: "Conseguir vasos descartables para la proxima",
      sensitive_data_detected: false
    }
  }
];
