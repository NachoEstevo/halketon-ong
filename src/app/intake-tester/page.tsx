import { AppShell } from "@/components/app/app-shell";
import { PageHeader } from "@/components/app/page-header";
import { IntakeTester } from "@/components/intake/intake-tester";

export const dynamic = "force-dynamic";

export default function IntakeTesterPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Ingesta interna"
        title="Enviar parte real"
        description="Texto o audio entran al mismo pipeline persistente que procesa los mensajes recibidos por WhatsApp."
      />

      <section className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="rounded-3xl border border-border bg-card p-5">
          <IntakeTester />
        </div>

        <aside className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Criterio operativo</h2>
          <div className="mt-4 grid gap-4 text-sm leading-6 text-muted-foreground">
            <p>
              El resultado debe crear un mensaje crudo, extraer un parte y
              devolver una confirmacion para el equipo de campo.
            </p>
            <p>
              Si faltan datos, el parte queda incompleto y aparece en la bandeja
              de revision.
            </p>
          </div>
        </aside>
      </section>
    </AppShell>
  );
}
