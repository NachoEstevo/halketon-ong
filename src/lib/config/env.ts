import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url()
});

const databaseEnvSchema = z.object({
  DATABASE_URL: z.string().min(1)
});

const openAIEnvSchema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_TRANSCRIPTION_MODEL: z.string().min(1),
  OPENAI_EXTRACTION_MODEL: z.string().min(1)
});

const kapsoEnvSchema = z.object({
  KAPSO_API_KEY: z.string().min(1),
  KAPSO_WEBHOOK_SECRET: z.string().min(1),
  KAPSO_PHONE_NUMBER_ID: z.string().min(1)
});

const kapsoWebhookEnvSchema = z.object({
  KAPSO_WEBHOOK_SECRET: z.string().min(1)
});

const kapsoPlatformEnvSchema = publicEnvSchema.extend({
  KAPSO_API_KEY: z.string().min(1)
});

const appEnvSchema = publicEnvSchema.extend({
  DEMO_ORGANIZATION_ID: z.string().min(1)
});

const serverEnvSchema = publicEnvSchema.extend({
  ...databaseEnvSchema.shape,
  ...openAIEnvSchema.shape,
  ...kapsoEnvSchema.shape,
  DEMO_ORGANIZATION_ID: z.string().min(1)
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type AppEnv = z.infer<typeof appEnvSchema>;
export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type OpenAIEnv = z.infer<typeof openAIEnvSchema>;
export type KapsoEnv = z.infer<typeof kapsoEnvSchema>;
export type KapsoWebhookEnv = z.infer<typeof kapsoWebhookEnvSchema>;
export type KapsoPlatformEnv = z.infer<typeof kapsoPlatformEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatEnvError(error: z.ZodError) {
  return error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
}

type EnvSource = Record<string, string | undefined>;

export function getPublicEnv(source: EnvSource = process.env): PublicEnv {
  return parseEnv(publicEnvSchema, source, "public");
}

export function getServerEnv(source: EnvSource = process.env): ServerEnv {
  assertServerEnvironment();
  return parseEnv(serverEnvSchema, source, "server");
}

export function getAppEnv(source: EnvSource = process.env): AppEnv {
  assertServerEnvironment();
  return parseEnv(appEnvSchema, source, "app");
}

export function getDatabaseEnv(source: EnvSource = process.env): DatabaseEnv {
  assertServerEnvironment();
  return parseEnv(databaseEnvSchema, source, "database");
}

export function getOpenAIEnv(source: EnvSource = process.env): OpenAIEnv {
  assertServerEnvironment();
  return parseEnv(openAIEnvSchema, source, "OpenAI");
}

export function getKapsoEnv(source: EnvSource = process.env): KapsoEnv {
  assertServerEnvironment();
  return parseEnv(kapsoEnvSchema, source, "Kapso");
}

export function getKapsoWebhookEnv(
  source: EnvSource = process.env
): KapsoWebhookEnv {
  assertServerEnvironment();
  return parseEnv(kapsoWebhookEnvSchema, source, "Kapso webhook");
}

export function getKapsoPlatformEnv(
  source: EnvSource = process.env
): KapsoPlatformEnv {
  assertServerEnvironment();
  return parseEnv(kapsoPlatformEnvSchema, source, "Kapso Platform");
}

function parseEnv<T>(
  schema: z.ZodType<T>,
  source: EnvSource,
  label: string
): T {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid ${label} environment: ${formatEnvError(parsed.error)}`);
  }

  return parsed.data;
}

function assertServerEnvironment() {
  if (typeof window !== "undefined") {
    throw new Error("Server environment was requested from the browser.");
  }
}
