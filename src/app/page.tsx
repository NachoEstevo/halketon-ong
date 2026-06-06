import Link from "next/link";
import { ArrowRight, BarChart3, Inbox, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

const entryPoints = [
  {
    href: "/intake-tester",
    icon: MessageCircle,
    title: "Intake tester",
    description: "Enviar partes internos al mismo pipeline real de ingesta."
  },
  {
    href: "/dashboard/reports",
    icon: Inbox,
    title: "Bandeja de partes",
    description: "Revisar, corregir y validar registros antes de medir impacto."
  },
  {
    href: "/dashboard/metrics",
    icon: BarChart3,
    title: "Metricas",
    description: "Leer resultados basados solamente en partes validados."
  }
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-12">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Paisanos
          </p>
          <h1 className="text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            El voluntario habla. El sistema estructura. El coordinador valida.
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
            Producto real para convertir partes de WhatsApp en registros,
            pendientes, metricas y reportes trazables para ONGs.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {entryPoints.map((entry) => (
            <Link
              key={entry.href}
              href={entry.href}
              className="group rounded-lg border border-border bg-card p-5 transition hover:border-foreground/30"
            >
              <entry.icon className="h-5 w-5 text-foreground" aria-hidden />
              <h2 className="mt-4 text-lg font-medium">{entry.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {entry.description}
              </p>
              <span className="mt-5 inline-flex items-center text-sm font-medium">
                Abrir
                <ArrowRight
                  className="ml-2 h-4 w-4 transition group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-10">
          <Button asChild>
            <Link href="/dashboard/reports">Ir al dashboard</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
