import { describe, expect, it } from "vitest";

import { activityExtractionSchema } from "./openai-extractor";
import { sampleMessages } from "@/lib/fixtures/sample-messages";

describe("OpenAI extraction schema", () => {
  it("accepts all expected sample extractions", () => {
    for (const sample of sampleMessages) {
      expect(() =>
        activityExtractionSchema.parse(sample.expectedExtraction)
      ).not.toThrow();
    }
  });

  it("rejects missing values that are omitted instead of set to null", () => {
    const withoutLocation: Record<string, unknown> = {
      ...sampleMessages[0].expectedExtraction
    };
    delete withoutLocation.location;

    expect(() => activityExtractionSchema.parse(withoutLocation)).toThrow();
  });
});
