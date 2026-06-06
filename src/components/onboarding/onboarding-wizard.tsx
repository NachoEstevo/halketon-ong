import Link from "next/link";

import { OnboardingNotice } from "@/components/onboarding/onboarding-errors";
import { onboardingSteps } from "@/components/onboarding/onboarding-steps";
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper";
import { Button } from "@/components/ui/button";
import type { OnboardingState } from "@/lib/domain/types";
import {
  saveContactsAction,
  saveCoordinatorsAction,
  saveInvitesAction,
  saveOrganizationAction,
  saveProgramsLocationsAction,
  saveWhatsAppAction,
  verifyFirstMessageAction
} from "@/app/onboarding/actions";

export function OnboardingWizard({
  organizationId,
  state,
  whatsappStatus
}: {
  organizationId: string | null;
  state: OnboardingState;
  whatsappStatus?: string | null;
}) {
  const currentStep = state.session?.currentStep ?? 1;
  const completedSteps = state.session?.completedSteps ?? [];
  const active = onboardingSteps[currentStep - 1] ?? onboardingSteps[0];

  return (
    <div className="grid gap-6">
      <OnboardingStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
      />

      {whatsappStatus === "connected" ? (
        <OnboardingNotice
          tone="success"
          title="WhatsApp conectado"
          body="Ahora mandemos un mensaje real para crear el primer parte."
        />
      ) : null}
      {state.session?.status === "blocked_support" ? (
        <OnboardingNotice
          tone="warning"
          title="Configuracion en soporte"
          body={
            state.session.supportReason ??
            "El equipo de Traza tiene que revisar la conexion antes de seguir."
          }
        />
      ) : null}

      <section className="rounded-3xl border border-border bg-card p-5">
        <p className="text-sm text-muted-foreground">Paso {active.number} de 7</p>
        <h2 className="mt-2 text-2xl font-semibold">{active.title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {active.body}
        </p>
        <div className="mt-6">{stepContent(currentStep, organizationId, state)}</div>
      </section>
    </div>
  );
}

function stepContent(
  step: number,
  organizationId: string | null,
  state: OnboardingState
) {
  if (step === 1) return <OrganizationForm />;
  if (!organizationId) {
    return (
      <OnboardingNotice
        tone="warning"
        title="Primero crea la organizacion"
        body="Necesitamos guardar el espacio de trabajo antes de continuar."
      />
    );
  }
  if (step === 2) return <WhatsAppForm organizationId={organizationId} />;
  if (step === 3) return <CoordinatorsForm organizationId={organizationId} />;
  if (step === 4) return <ProgramsForm organizationId={organizationId} />;
  if (step === 5) return <ContactsForm organizationId={organizationId} />;
  if (step === 6) {
    return (
      <TestMessageForm
        organizationId={organizationId}
        connectedNumber={state.whatsappConnection?.displayPhoneNumber}
      />
    );
  }
  return <DoneStep organizationId={organizationId} firstReportId={state.session?.firstReportId} />;
}

function OrganizationForm() {
  return (
    <form action={saveOrganizationAction} className="grid gap-4 md:grid-cols-2">
      <Field label="Nombre de la ONG" name="organizationName" required />
      <Field label="Email coordinador principal" name="ownerEmail" type="email" required />
      <Field label="Nombre coordinador" name="ownerName" />
      <Field label="Pais" name="country" defaultValue="AR" required />
      <Field
        label="Zona horaria"
        name="timezone"
        defaultValue="America/Argentina/Buenos_Aires"
        required
      />
      <label className="md:col-span-2 flex items-start gap-3 text-sm">
        <input name="privacyAcknowledged" type="checkbox" value="yes" required />
        <span>No vamos a pedir nombres de beneficiarios si no son necesarios.</span>
      </label>
      <Submit label="Crear espacio" />
    </form>
  );
}

function WhatsAppForm({ organizationId }: { organizationId: string }) {
  return (
    <form action={saveWhatsAppAction} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="organizationId" value={organizationId} />
      <label className="grid gap-2 text-sm">
        <span>Que prefieren hacer?</span>
        <select name="setupMode" className="rounded-xl border border-border bg-background px-3 py-2">
          <option value="existing_number">Conectar mi numero actual</option>
          <option value="provision_new">Provisionar un numero nuevo</option>
          <option value="support">Necesito ayuda para elegir</option>
        </select>
      </label>
      <Field label="Nombre visible" name="displayName" defaultValue="Traza" required />
      <Field label="Pais" name="country" defaultValue="AR" required />
      <Field label="Numero actual" name="currentWhatsAppNumber" />
      <Submit label="Continuar con WhatsApp" />
    </form>
  );
}

function CoordinatorsForm({ organizationId }: { organizationId: string }) {
  return (
    <form action={saveCoordinatorsAction} className="grid gap-4">
      <input type="hidden" name="organizationId" value={organizationId} />
      <Field label="Email admin" name="adminEmail" type="email" required />
      <Textarea
        label="Otros coordinadores"
        name="coordinatorEmails"
        placeholder={"uno@ong.org\ndos@ong.org"}
      />
      <Submit label="Guardar coordinadores" />
    </form>
  );
}

function ProgramsForm({ organizationId }: { organizationId: string }) {
  return (
    <form action={saveProgramsLocationsAction} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="organizationId" value={organizationId} />
      <Textarea label="Programas" name="programs" defaultValue={"Alimentos\nEducacion"} />
      <Textarea label="Sedes" name="locations" placeholder={"Moreno\nSan Martin"} />
      <label className="md:col-span-2 flex items-start gap-3 text-sm">
        <input name="worksWithoutFixedLocation" type="checkbox" value="yes" />
        <span>Trabajamos sin sede fija</span>
      </label>
      <Submit label="Guardar estructura" />
    </form>
  );
}

function ContactsForm({ organizationId }: { organizationId: string }) {
  return (
    <form action={saveContactsAction} className="grid gap-4">
      <input type="hidden" name="organizationId" value={organizationId} />
      <Textarea
        label="Contactos"
        name="contacts"
        placeholder="Ana,+5491111111111,volunteer"
      />
      <Submit label="Guardar contactos" />
    </form>
  );
}

function TestMessageForm({
  organizationId,
  connectedNumber
}: {
  organizationId: string;
  connectedNumber?: string | null;
}) {
  return (
    <form action={verifyFirstMessageAction} className="grid gap-4">
      <input type="hidden" name="organizationId" value={organizationId} />
      <OnboardingNotice
        title="Mensaje sugerido"
        body={`Mandalo a ${connectedNumber ?? "tu numero conectado"}: Terminamos la jornada en San Martin. Vinieron 34 personas, entregamos 28 kits, faltaron 6, hubo dos familias para seguimiento y volvemos el martes.`}
      />
      <Submit label="Ya mande el mensaje" />
    </form>
  );
}

function DoneStep({
  organizationId,
  firstReportId
}: {
  organizationId: string;
  firstReportId?: string | null;
}) {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/dashboard">Abrir dashboard</Link>
        </Button>
        {firstReportId ? (
          <Button asChild variant="outline">
            <Link href={`/dashboard/reports/${firstReportId}`}>
              Abrir primer parte
            </Link>
          </Button>
        ) : null}
      </div>

      <form action={saveInvitesAction} className="grid gap-4">
        <input type="hidden" name="organizationId" value={organizationId} />
        <Textarea
          label="Invitar equipo"
          name="inviteEmails"
          placeholder={"direccion@ong.org\nprograma@ong.org"}
        />
        <Submit label="Guardar invitaciones" />
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required = false
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span>{label}</span>
      <input
        className="rounded-xl border border-border bg-background px-3 py-2"
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
      />
    </label>
  );
}

function Textarea({
  label,
  name,
  defaultValue,
  placeholder
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span>{label}</span>
      <textarea
        className="min-h-32 rounded-xl border border-border bg-background px-3 py-2"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
      />
    </label>
  );
}

function Submit({ label }: { label: string }) {
  return (
    <div className="md:col-span-2">
      <Button type="submit">{label}</Button>
    </div>
  );
}
