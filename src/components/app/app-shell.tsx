"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  FileText,
  Home,
  Inbox,
  MessageCircle
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Resumen", icon: Home },
  { href: "/dashboard/reports", label: "Bandeja", icon: Inbox },
  {
    href: "/dashboard/field-tasks",
    label: "Tareas de campo",
    icon: ClipboardList
  },
  { href: "/dashboard/metrics", label: "Metricas", icon: BarChart3 },
  { href: "/dashboard/monthly-summary", label: "Cierre", icon: FileText },
  { href: "/intake-tester", label: "Ingesta interna", icon: MessageCircle }
];

export function AppShell({
  children,
  organizationName = "Traza Demo",
  environmentLabel = "Demo Neon"
}: {
  children: ReactNode;
  organizationName?: string;
  environmentLabel?: string;
}) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_82%_0%,rgba(130,178,152,0.22),transparent_32%),radial-gradient(circle_at_18%_12%,rgba(126,183,209,0.18),transparent_30%)]" />
      <div className="mx-auto grid min-h-screen w-full max-w-[1540px] grid-cols-1 lg:grid-cols-[252px_1fr]">
        <aside className="hidden border-r border-border bg-card/75 px-4 py-5 backdrop-blur-xl lg:block">
          <BrandBlock
            organizationName={organizationName}
            environmentLabel={environmentLabel}
          />
          <nav className="mt-9 grid gap-1">
            {navItems.map((item) => (
              <NavLink key={item.href} item={item} />
            ))}
          </nav>
          <div className="mt-10 rounded-2xl border border-border bg-background/70 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Ciclo operativo
            </p>
            <p className="mt-2 text-sm leading-6">
              Capturar, estructurar, validar y reportar sin pedirle al equipo de
              campo otra herramienta.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-xl lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <Link href="/dashboard" className="text-lg font-semibold">
                Traza
              </Link>
              <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                {environmentLabel}
              </span>
            </div>
            <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {navItems.map((item) => (
                <MobileNavLink key={item.href} item={item} />
              ))}
            </nav>
          </header>

          <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1180px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

function BrandBlock({
  organizationName,
  environmentLabel
}: {
  organizationName: string;
  environmentLabel: string;
}) {
  return (
    <div>
      <Link href="/dashboard" className="text-2xl font-semibold">
        Traza
      </Link>
      <div className="mt-4 rounded-2xl border border-border bg-background/75 p-3">
        <p className="text-sm font-medium">{organizationName}</p>
        <p className="mt-1 text-xs text-muted-foreground">{environmentLabel}</p>
      </div>
    </div>
  );
}

function NavLink({
  item
}: {
  item: (typeof navItems)[number];
}) {
  const pathname = usePathname();
  const active =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(item.href));

  return (
    <Link
      href={item.href}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <item.icon className="h-4 w-4" aria-hidden />
      {item.label}
    </Link>
  );
}

function MobileNavLink({
  item
}: {
  item: (typeof navItems)[number];
}) {
  const pathname = usePathname();
  const active =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(item.href));

  return (
    <Link
      href={item.href}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center rounded-full border px-3 text-sm font-medium transition",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground"
      )}
    >
      {item.label}
    </Link>
  );
}
