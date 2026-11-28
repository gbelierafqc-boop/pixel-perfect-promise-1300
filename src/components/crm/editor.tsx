import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { saveRecord } from "@/lib/crm/crm.functions";
import { listOptions } from "@/lib/crm/queries";
import {
  brandFields,
  investorFields,
  fieldValue,
  type RecordData,
  type Field,
  type JsonValue,
} from "@/lib/crm/model";
import { toast } from "sonner";
import { Save, LoaderCircle } from "lucide-react";
import type { FormEvent } from "react";
type Editable = "brands" | "investors" | "contacts" | "tasks" | "meetings";
export function Editor({
  table,
  record,
  relation = {},
  open,
  onClose,
  onSaved,
}: {
  table: Editable;
  record?: RecordData;
  relation?: Record<string, string | null>;
  open: boolean;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveRecord);
  const qc = useQueryClient();
  const stages = useQuery(
    listOptions({ table: "stages", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const brands = useQuery({
    ...listOptions({ table: "brands", page: 0, search: "", status: "", sector: "", province: "" }),
    enabled: table === "tasks" || table === "meetings",
  });
  const investors = useQuery({
    ...listOptions({
      table: "investors",
      page: 0,
      search: "",
      status: "",
      sector: "",
      province: "",
    }),
    enabled: table === "tasks" || table === "meetings",
  });
  const fields: Field[] =
    table === "brands"
      ? brandFields
      : table === "investors"
        ? investorFields
        : table === "contacts"
          ? [
              { key: "name", label: "Nombre", required: true, main: true },
              { key: "position", label: "Cargo", main: true },
              { key: "email", label: "Correo", type: "email", main: true },
              { key: "phone", label: "Teléfono", main: true },
            ]
          : [
              {
                key: "title",
                label: table === "tasks" ? "Título de la tarea" : "Título de la reunión",
                required: true,
                main: true,
              },
              { key: "description", label: "Descripción", type: "textarea", main: true },
              ...(table === "meetings"
                ? [{ key: "location", label: "Lugar o enlace", main: true } as Field]
                : []),
            ];
  const label =
    table === "brands"
      ? "marca"
      : table === "investors"
        ? "inversor"
        : table === "contacts"
          ? "contacto"
          : table === "tasks"
            ? "tarea"
            : "reunión";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload: Record<string, JsonValue> = { ...relation };
    const details: Record<string, JsonValue> = { ...record?.details };
    for (const f of fields) {
      const v = String(form.get(f.key) ?? "").trim();
      if (f.main)
        payload[f.key] = f.type === "number" ? Number(v || 0) : f.type === "date" ? v || null : v;
      else details[f.key] = f.type === "number" && v ? Number(v) : v;
    }
    if (table === "brands" || table === "investors") {
      payload["details"] = details;
      payload["status"] = String(form.get("status") ?? "");
      if (table === "brands") payload["in_sales"] = form.get("in_sales") === "on";
      if (table === "investors")
        payload["advisor_id"] = String(form.get("advisor_id") ?? "") || null;
    }
    if (table === "tasks" || table === "meetings") {
      const date = String(form.get("date") ?? "");
      if (!date) {
        toast.error("Indicá fecha y hora");
        return;
      }
      payload[table === "tasks" ? "due_at" : "starts_at"] = new Date(date).toISOString();
      payload["assignee_id"] = String(form.get("assignee_id") ?? "") || null;
      payload["status"] = String(form.get("status") ?? "");
      if (table === "tasks") {
        payload["priority"] = String(form.get("priority") ?? "Media");
        const remind = String(form.get("remind_at") ?? "");
        payload["remind_at"] = remind ? new Date(remind).toISOString() : null;
      }
      if (!relation["brand_id"] && !relation["investor_id"]) {
        const related = String(form.get("related") ?? "");
        payload["brand_id"] = related.startsWith("b:") ? related.slice(2) : null;
        payload["investor_id"] = related.startsWith("i:") ? related.slice(2) : null;
      }
    }
    setBusy(true);
    try {
      const result = await save({ data: { table, id: record?.id ?? null, payload } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success(
        `${label[0]?.toUpperCase()}${label.slice(1)} guardad${table === "investors" ? "o" : "a"}`,
      );
      onClose();
      if (result.id) onSaved?.(result.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  }
  const localDate = (value: string | undefined | null) => {
    if (!value) return "";
    const d = new Date(value);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent className="dialog-scroll max-w-3xl w-[calc(100%-24px)]">
        <DialogTitle>
          {record ? "Editar" : "Nueva ficha de"} {label}
        </DialogTitle>
        <DialogDescription>Información de {label} · 300 ARGENTINA</DialogDescription>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            {fields.map((f) => (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <label className="field-label" htmlFor={`f-${f.key}`}>
                  {f.label}
                  {f.required ? " *" : ""}
                </label>
                {f.type === "textarea" ? (
                  <textarea
                    className="field"
                    id={`f-${f.key}`}
                    name={f.key}
                    defaultValue={record ? fieldValue(record, f.key) : ""}
                  />
                ) : (
                  <input
                    className="field"
                    id={`f-${f.key}`}
                    name={f.key}
                    type={f.type ?? "text"}
                    required={f.required ?? false}
                    min={f.type === "number" ? 0 : undefined}
                    defaultValue={record ? fieldValue(record, f.key) : ""}
                  />
                )}
              </div>
            ))}
            {(table === "brands" || table === "investors") && (
              <div>
                <label className="field-label" htmlFor="f-status">
                  Estado de la oportunidad
                </label>
                <select
                  className="field"
                  id="f-status"
                  name="status"
                  defaultValue={
                    record?.status ?? (table === "brands" ? "Nueva candidata" : "Nuevo interesado")
                  }
                >
                  {stages.data?.rows
                    .filter((s) => s.kind === (table === "brands" ? "brand" : "investor"))
                    .map((s) => (
                      <option key={s.id}>{s.name}</option>
                    ))}
                </select>
              </div>
            )}
            {table === "brands" && (
              <label className="flex gap-2 items-center text-sm pt-5">
                <input
                  type="checkbox"
                  name="in_sales"
                  className="accent-primary size-4"
                  defaultChecked={record?.in_sales}
                />
                Disponible en el área de Ventas
              </label>
            )}
            {table === "investors" && (
              <div>
                <label className="field-label" htmlFor="advisor">
                  Asesor responsable
                </label>
                <select
                  className="field"
                  id="advisor"
                  name="advisor_id"
                  defaultValue={record?.advisor_id ?? ""}
                >
                  <option value="">Sin asignar</option>
                  {profiles.data?.rows.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {(table === "tasks" || table === "meetings") && (
              <>
                <div>
                  <label className="field-label" htmlFor="date">
                    {table === "tasks" ? "Vencimiento" : "Fecha y hora"} *
                  </label>
                  <input
                    className="field"
                    id="date"
                    name="date"
                    type="datetime-local"
                    required
                    defaultValue={localDate(record?.due_at ?? record?.starts_at)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="assignee">
                    Responsable
                  </label>
                  <select
                    className="field"
                    id="assignee"
                    name="assignee_id"
                    defaultValue={record?.assignee_id ?? ""}
                  >
                    <option value="">Sin asignar</option>
                    {profiles.data?.rows.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.display_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="event-status">
                    Estado
                  </label>
                  <select
                    className="field"
                    id="event-status"
                    name="status"
                    defaultValue={record?.status ?? "Pendiente"}
                  >
                    {(table === "tasks"
                      ? ["Pendiente", "En curso", "Completada"]
                      : ["Pendiente", "Realizada", "Cancelada"]
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                {!relation["brand_id"] && !relation["investor_id"] && (
                  <div>
                    <label className="field-label" htmlFor="related">
                      Marca o inversor relacionado
                    </label>
                    <select
                      className="field"
                      id="related"
                      name="related"
                      defaultValue={
                        record?.brand_id
                          ? `b:${record.brand_id}`
                          : record?.investor_id
                            ? `i:${record.investor_id}`
                            : ""
                      }
                    >
                      <option value="">Sin relación</option>
                      <optgroup label="Marcas">
                        {brands.data?.rows.map((r) => (
                          <option key={r.id} value={`b:${r.id}`}>
                            {r.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Inversores">
                        {investors.data?.rows.map((r) => (
                          <option key={r.id} value={`i:${r.id}`}>
                            {r.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}
                {table === "tasks" && (
                  <>
                    <div>
                      <label className="field-label" htmlFor="priority">
                        Prioridad
                      </label>
                      <select
                        className="field"
                        id="priority"
                        name="priority"
                        defaultValue={record?.priority ?? "Media"}
                      >
                        <option>Alta</option>
                        <option>Media</option>
                        <option>Baja</option>
                      </select>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="remind">
                        Recordatorio
                      </label>
                      <input
                        className="field"
                        id="remind"
                        name="remind_at"
                        type="datetime-local"
                        defaultValue={localDate(record?.remind_at)}
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancelar
            </Button>
            <Button disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Save />}Guardar {label}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
