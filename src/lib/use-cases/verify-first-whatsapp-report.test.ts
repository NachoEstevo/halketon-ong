import { describe, expect, it } from "vitest";

import { verifyFirstWhatsAppReport } from "@/lib/use-cases/verify-first-whatsapp-report";

describe("verifyFirstWhatsAppReport", () => {
  it("completes onboarding only for processed Kapso reports", async () => {
    const onboardingRepository = fakeOnboardingRepository("connected");
    const reportsRepository = {
      async findLatestRawMessageWithReport() {
        return {
          rawMessage: {
            id: "raw-1",
            provider: "kapso" as const,
            processingStatus: "processed" as const,
            processingError: null
          },
          report: { id: "report-1" }
        };
      }
    };

    await expect(
      verifyFirstWhatsAppReport(
        { organizationId: "org_demo" },
        { onboardingRepository, reportsRepository }
      )
    ).resolves.toEqual({ ok: true, reportId: "report-1" });
    expect(onboardingRepository.completed).toEqual(["org_demo", "report-1"]);
  });

  it("does not complete onboarding from an internal tester message", async () => {
    const onboardingRepository = fakeOnboardingRepository("connected");
    const reportsRepository = {
      async findLatestRawMessageWithReport() {
        return {
          rawMessage: {
            id: "raw-1",
            provider: "internal" as const,
            processingStatus: "processed" as const,
            processingError: null
          },
          report: { id: "report-1" }
        };
      }
    };

    await expect(
      verifyFirstWhatsAppReport(
        { organizationId: "org_demo" },
        { onboardingRepository, reportsRepository }
      )
    ).resolves.toEqual({
      ok: false,
      message: "El primer parte tiene que venir de WhatsApp real, no de ingesta interna."
    });
  });

  it("returns processing errors without marking onboarding complete", async () => {
    const onboardingRepository = fakeOnboardingRepository("connected");
    const reportsRepository = {
      async findLatestRawMessageWithReport() {
        return {
          rawMessage: {
            id: "raw-1",
            provider: "kapso" as const,
            processingStatus: "failed" as const,
            processingError: "OpenAI not configured"
          },
          report: null
        };
      }
    };

    await expect(
      verifyFirstWhatsAppReport(
        { organizationId: "org_demo" },
        { onboardingRepository, reportsRepository }
      )
    ).resolves.toEqual({
      ok: false,
      message: "Recibimos el mensaje, pero fallo el procesamiento: OpenAI not configured"
    });
  });

  it("waits when there is no new WhatsApp message yet", async () => {
    await expect(
      verifyFirstWhatsAppReport(
        { organizationId: "org_demo" },
        {
          onboardingRepository: fakeOnboardingRepository("connected"),
          reportsRepository: {
            async findLatestRawMessageWithReport() {
              return null;
            }
          }
        }
      )
    ).resolves.toEqual({
      ok: false,
      message: "Todavia no recibimos el mensaje. Revisa que lo mandaste al numero correcto."
    });
  });
});

function fakeOnboardingRepository(status: "connected" | "not_started") {
  return {
    completed: null as unknown,
    async getOnboardingState() {
      return {
        session: { id: "session-1" },
        whatsappConnection: { status }
      };
    },
    async completeOnboarding(organizationId: string, reportId: string) {
      this.completed = [organizationId, reportId];
    }
  };
}
