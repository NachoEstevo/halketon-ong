import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { OnboardingState } from "@/lib/domain/types";

export function OnboardingHandoffBanner({
  organizationId,
  state
}: {
  organizationId: string;
  state: OnboardingState | null;
}) {
  const session = state?.session;

  if (!session || session.status === "completed") {
    return null;
  }

  const description =
    session.status === "ready_to_test"
      ? "WhatsApp ya esta conectado. Envia el primer parte real para activar el dashboard."
      : "Completa el setup guiado antes de usar Traza con el equipo.";

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold">Onboarding pendiente</p>
          <p className="mt-1 max-w-2xl text-sm leading-6">{description}</p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/onboarding?organizationId=${organizationId}`}>
            Abrir setup
          </Link>
        </Button>
      </div>
    </section>
  );
}
