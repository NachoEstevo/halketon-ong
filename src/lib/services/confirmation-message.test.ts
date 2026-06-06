import { describe, expect, it } from "vitest";

import { buildConfirmationMessage } from "./confirmation-message";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("confirmation message", () => {
  it("summarizes extracted fields briefly", () => {
    expect(buildConfirmationMessage(sampleMessages[0].expectedExtraction)).toBe(
      "Registrado. Detecte: San Martin · jornada de alimentos · 34 personas · 28 kits · 2 seguimientos. Pendiente de validacion."
    );
  });

  it("asks one clarification for the most important missing field", () => {
    expect(buildConfirmationMessage(sampleMessages[3].expectedExtraction)).toBe(
      "No pude registrar un parte completo. ¿Que actividad realizaron?"
    );
  });
});
