import "server-only";

import type { RawMessage } from "@/lib/domain/types";
import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";
import { createReportsRepository } from "@/lib/persistence/reports-repository";

interface VerifyInput {
  organizationId: string;
  since?: string;
}

interface VerifyDependencies {
  onboardingRepository?: {
    getOnboardingState(organizationId: string): Promise<{
      whatsappConnection: { status: string } | null;
    }>;
    completeOnboarding(
      organizationId: string,
      firstReportId: string
    ): Promise<unknown>;
  };
  reportsRepository?: {
    findLatestRawMessageWithReport(
      organizationId: string,
      since?: string
    ): Promise<{
      rawMessage: Pick<RawMessage, "id" | "provider" | "processingStatus" | "processingError">;
      report: { id: string } | null;
    } | null>;
  };
}

export async function verifyFirstWhatsAppReport(
  input: VerifyInput,
  dependencies: VerifyDependencies = {}
) {
  const onboardingRepository =
    dependencies.onboardingRepository ?? createOnboardingRepository();
  const reportsRepository =
    dependencies.reportsRepository ?? createReportsRepository();
  const state = await onboardingRepository.getOnboardingState(input.organizationId);

  if (state.whatsappConnection?.status !== "connected") {
    return {
      ok: false as const,
      message: "WhatsApp todavia no esta conectado."
    };
  }

  const latest = await reportsRepository.findLatestRawMessageWithReport(
    input.organizationId,
    input.since
  );

  if (!latest) {
    return {
      ok: false as const,
      message:
        "Todavia no recibimos el mensaje. Revisa que lo mandaste al numero correcto."
    };
  }
  if (latest.rawMessage.provider !== "kapso") {
    return {
      ok: false as const,
      message:
        "El primer parte tiene que venir de WhatsApp real, no de ingesta interna."
    };
  }
  if (latest.rawMessage.processingStatus === "failed") {
    return {
      ok: false as const,
      message: `Recibimos el mensaje, pero fallo el procesamiento: ${
        latest.rawMessage.processingError ?? "error desconocido"
      }`
    };
  }
  if (latest.rawMessage.processingStatus !== "processed" || !latest.report) {
    return {
      ok: false as const,
      message: "Recibimos el mensaje y todavia lo estamos procesando."
    };
  }

  await onboardingRepository.completeOnboarding(
    input.organizationId,
    latest.report.id
  );
  return { ok: true as const, reportId: latest.report.id };
}
