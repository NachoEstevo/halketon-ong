import type { Contact } from "@/lib/domain/types";
import { Button } from "@/components/ui/button";

export function FieldTaskForm({
  contacts,
  action
}: {
  contacts: Contact[];
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={action} className="grid gap-5 rounded-3xl border border-border bg-card p-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Titulo" name="title" required placeholder="Entrega de alimentos" />
        <Field label="Lugar" name="locationLabel" placeholder="Villa Hidalgo" />
        <Field label="Horario" name="scheduledStartAt" type="datetime-local" />
        <label className="grid gap-2 text-sm font-medium">
          Prioridad
          <select
            name="priority"
            defaultValue="normal"
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="low">Baja</option>
            <option value="normal">Normal</option>
            <option value="high">Alta</option>
          </select>
        </label>
      </div>

      <label className="grid gap-2 text-sm font-medium">
        Indicaciones
        <textarea
          name="description"
          rows={4}
          className="rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Que tiene que hacer, que registrar y que avisar al terminar."
        />
      </label>

      <section className="grid gap-4 rounded-2xl border border-border bg-background/65 p-4">
        <div>
          <h2 className="font-medium">Voluntario</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Elegi uno existente o cargalo rapido con nombre y telefono.
          </p>
        </div>
        <label className="grid gap-2 text-sm font-medium">
          Existente
          <select
            name="contactId"
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">Crear nuevo voluntario</option>
            {contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.name ?? contact.phone} {contact.phone ? `· ${contact.phone}` : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Nombre nuevo" name="contactName" placeholder="Ana Voluntaria" />
          <Field label="Telefono nuevo" name="contactPhone" placeholder="541100000001" />
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit">Crear tarea</Button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  placeholder
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}
