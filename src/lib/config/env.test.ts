import { describe, expect, it } from "vitest";

import {
  getAppEnv,
  getDatabaseEnv,
  getKapsoPlatformEnv,
  getKapsoWebhookEnv,
  getOpenAIEnv,
  getPublicEnv,
  getServerEnv
} from "./env";

const validEnv = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgresql://user:password@host.neon.tech/neondb?sslmode=require",
  OPENAI_API_KEY: "openai-key",
  OPENAI_TRANSCRIPTION_MODEL: "gpt-4o-mini-transcribe",
  OPENAI_EXTRACTION_MODEL: "gpt-5-mini",
  KAPSO_API_KEY: "kapso-key",
  KAPSO_WEBHOOK_SECRET: "webhook-secret",
  KAPSO_PHONE_NUMBER_ID: "phone-number-id",
  DEMO_ORGANIZATION_ID: "org_demo"
};

describe("environment validation", () => {
  it("accepts a complete server environment", () => {
    expect(getServerEnv(validEnv).KAPSO_PHONE_NUMBER_ID).toBe(
      "phone-number-id"
    );
  });

  it("accepts public environment values", () => {
    expect(getPublicEnv(validEnv).NEXT_PUBLIC_APP_URL).toBe(
      "http://localhost:3000"
    );
  });

  it("accepts database-only environment values", () => {
    expect(getDatabaseEnv(validEnv).DATABASE_URL).toContain("postgresql://");
  });

  it("accepts app-only environment values", () => {
    expect(getAppEnv(validEnv).DEMO_ORGANIZATION_ID).toBe("org_demo");
  });

  it("does not require Kapso for OpenAI config", () => {
    expect(
      getOpenAIEnv({ ...validEnv, KAPSO_API_KEY: "" }).OPENAI_EXTRACTION_MODEL
    ).toBe("gpt-5-mini");
  });

  it("only requires the webhook secret for Kapso webhook validation", () => {
    expect(
      getKapsoWebhookEnv({ KAPSO_WEBHOOK_SECRET: "webhook-secret" })
        .KAPSO_WEBHOOK_SECRET
    ).toBe("webhook-secret");
  });

  it("accepts Kapso Platform setup without a fixed phone number id", () => {
    expect(
      getKapsoPlatformEnv({ ...validEnv, KAPSO_PHONE_NUMBER_ID: "" })
        .NEXT_PUBLIC_APP_URL
    ).toBe("http://localhost:3000");
  });

  it("fails clearly when a required secret is missing", () => {
    expect(() =>
      getServerEnv({ ...validEnv, KAPSO_API_KEY: "" })
    ).toThrow(/KAPSO_API_KEY/);
  });
});
