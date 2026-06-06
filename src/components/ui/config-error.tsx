export function ConfigError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Error desconocido";

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
      <h2 className="font-medium">Configuracion requerida</h2>
      <p className="mt-2 leading-6">{message}</p>
    </div>
  );
}
