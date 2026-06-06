"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, FileText, Send } from "lucide-react";

import { Button } from "@/components/ui/button";

type IntakeResult = {
  rawMessageId?: string;
  reportId?: string;
  status?: string;
  confirmation?: string;
  extracted?: unknown;
  error?: string;
};

export function IntakeTester() {
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [error, setError] = useState<string>("");
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setError("");
    setResult(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/internal/intake-test", {
          method: "POST",
          body: formData
        });
        const payload = parseResponse(await response.text());

        if (!response.ok) {
          setError(payload.error ?? "No se pudo procesar el parte.");
          return;
        }

        setResult(payload);
      } catch (submitError) {
        setError(errorMessage(submitError));
      }
    });
  }

  return (
    <form action={submit} className="grid gap-5">
      <label className="grid gap-2 text-sm font-medium">
        Texto del parte
        <textarea
          name="text"
          rows={7}
          className="w-full rounded-2xl border border-border bg-background p-4 text-sm leading-6 outline-none transition focus:ring-2 focus:ring-ring"
          placeholder="Terminamos la jornada en San Martin..."
        />
      </label>

      <label className="grid gap-2 text-sm font-medium">
        Audio real
        <input
          name="audio"
          type="file"
          accept="audio/*"
          className="min-h-11 rounded-2xl border border-border bg-background px-4 py-3 text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Send className="mr-2 h-4 w-4" aria-hidden />
          {pending ? "Procesando" : "Enviar a ingesta real"}
        </Button>
        {pending ? (
          <span className="text-sm text-muted-foreground">
            Transcribiendo, extrayendo y guardando en Neon.
          </span>
        ) : null}
      </div>

      {error ? <ErrorPanel message={error} /> : null}
      {result ? <SuccessPanel result={result} /> : null}
    </form>
  );
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>{message}</p>
      </div>
    </div>
  );
}

function SuccessPanel({ result }: { result: IntakeResult }) {
  return (
    <div className="rounded-2xl border border-success/30 bg-success/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" aria-hidden />
          <div>
            <p className="font-medium text-success">Parte recibido</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Estado: {result.status ?? "pendiente"}
            </p>
          </div>
        </div>

        {result.reportId ? (
          <Button asChild size="sm" variant="outline">
            <Link href={`/dashboard/reports/${result.reportId}`}>
              <FileText className="mr-2 h-4 w-4" aria-hidden />
              Abrir parte
            </Link>
          </Button>
        ) : null}
      </div>

      {result.confirmation ? (
        <div className="mt-4 rounded-xl border border-border bg-card p-3 text-sm leading-6">
          {result.confirmation}
        </div>
      ) : null}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-muted-foreground">
          Ver datos extraidos
        </summary>
        <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-card p-4 text-xs text-muted-foreground">
          {JSON.stringify(result.extracted ?? result, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function parseResponse(responseText: string): IntakeResult {
  try {
    return JSON.parse(responseText) as IntakeResult;
  } catch {
    return { error: responseText };
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo procesar el parte.";
}
