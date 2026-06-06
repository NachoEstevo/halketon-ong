import { describe, expect, it } from "vitest";

import { onboardingSteps } from "@/components/onboarding/onboarding-steps";

describe("onboarding steps", () => {
  it("keeps the wizard capped at seven human-readable steps", () => {
    expect(onboardingSteps.map((step) => step.title)).toEqual([
      "Empecemos por tu ONG",
      "Conectar WhatsApp",
      "Quien revisa los partes",
      "Como nombran sus actividades",
      "A quien puede reconocer Traza",
      "Probemos el bot",
      "Ya funciona"
    ]);
    expect(onboardingSteps).toHaveLength(7);
  });
});
