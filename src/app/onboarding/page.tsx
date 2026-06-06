import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { ConfigError } from "@/components/ui/config-error";
import type { OnboardingState } from "@/lib/domain/types";
import { createOnboardingRepository } from "@/lib/persistence/onboarding-repository";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams
}: {
  searchParams: Promise<{
    organizationId?: string;
    whatsapp?: string;
  }>;
}) {
  const params = await searchParams;
  const result = await loadOnboarding(params.organizationId);

  if ("error" in result) {
    return (
      <AppShell>
        <ConfigError error={result.error} />
      </AppShell>
    );
  }

  return (
    <AppShell organizationName="Onboarding Traza" environmentLabel="Setup">
      <PageHeader
        eyebrow="Onboarding"
        title="Configurar Traza"
        description="Un flujo corto para conectar WhatsApp, cargar equipo y probar el primer parte real."
      />
      <OnboardingWizard
        organizationId={params.organizationId ?? null}
        state={result.state}
        whatsappStatus={params.whatsapp}
      />
    </AppShell>
  );
}

async function loadOnboarding(organizationId: string | undefined): Promise<
  | { state: OnboardingState }
  | { error: unknown }
> {
  if (!organizationId) {
    return {
      state: {
        session: null,
        whatsappConnection: null
      }
    };
  }

  try {
    return {
      state: await createOnboardingRepository().getOnboardingState(organizationId)
    };
  } catch (error) {
    return { error };
  }
}
