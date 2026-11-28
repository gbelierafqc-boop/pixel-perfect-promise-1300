import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listOptions } from "@/lib/crm/queries";
import { dateLabel, type RecordData } from "@/lib/crm/model";
import { PageTitle, Empty, Loading, Pager } from "./common";
import { Eye, History } from "lucide-react";
export const tableLabels: Record<string, string> = {
  brands: "Marcas",
  investors: "Inversores",
  notes: "Notas internas",
  messages: "Mensajes",
  contacts: "Contactos",
  tasks: "Tareas",
  meetings: "Reuniones",
  conversations: "Conversaciones",
  stages: "Etapas",
  brand_investors: "Vinculación de inversores",
};
export function Activity({ recordId }: { recordId?: string }) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<RecordData | null>(null);
  const query = useQuery(
    listOptions({
      table: "audit_logs",
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      ...(recordId ? { entityKey: "record_id" as const, entityId: recordId } : {}),
    }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const author = (id: string | null | undefined) =>
    profiles.data?.rows.find((p) => p.id === id)?.display_name || "Sistema";
  return (
    <>
      {!recordId && (
        <PageTitle
          eyebrow="TRAZABILIDAD"
          title="Historial de actividad"
          description="Quién cambió qué y cuándo."
        />
      )}
      <div className="panel overflow-hidden">
        {query.isPending ? (
          <Loading />
        ) : !query.data?.rows.length ? (
          <Empty title="Sin modificaciones registradas" />
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Acción</th>
                  <th>Registro</th>
                  <th>Autor</th>
                  <th>Fecha y hora</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {query.data.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span
                        className="badge"
                        data-tone={
                          r.action === "DELETE" ? "primary" : r.action === "INSERT" ? "success" : ""
                        }
                      >
                        {r.action === "INSERT"
                          ? "Creación"
                          : r.action === "UPDATE"
                            ? "Edición"
                            : "Eliminación"}
                      </span>
                    </td>
                    <td>
                      <p className="font-semibold text-sm">
                        {String(
                          r.after_data?.["name"] ??
                            r.after_data?.["title"] ??
                            r.before_data?.["name"] ??
                            r.before_data?.["title"] ??
                            tableLabels[r.table_name ?? ""] ??
                            r.table_name,
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tableLabels[r.table_name ?? ""] ?? r.table_name}
                      </p>
                    </td>
                    <td className="whitespace-nowrap">{author(r.actor_id)}</td>
                    <td className="whitespace-nowrap text-muted-foreground">
                      {dateLabel(r.occurred_at, true)}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Ver cambios"
                        aria-label="Ver cambios"
                        onClick={() => setSelected(r)}
                      >
                        <Eye />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} count={query.data?.count ?? 0} onChange={setPage} />
      </div>
      <Dialog
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      >
        <DialogContent className="dialog-scroll max-w-3xl w-[calc(100%-24px)]">
          <DialogTitle>Detalle de modificación</DialogTitle>
          <DialogDescription>
            {author(selected?.actor_id)} · {dateLabel(selected?.occurred_at, true)}
          </DialogDescription>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold mb-2 text-sm">Antes</h3>
              <pre className="text-xs bg-secondary p-4 rounded-md whitespace-pre-wrap break-all">
                {selected?.before_data
                  ? JSON.stringify(selected.before_data, null, 2)
                  : "No existía"}
              </pre>
            </div>
            <div>
              <h3 className="font-semibold mb-2 text-sm">Después</h3>
              <pre className="text-xs bg-secondary p-4 rounded-md whitespace-pre-wrap break-all">
                {selected?.after_data
                  ? JSON.stringify(selected.after_data, null, 2)
                  : "Registro eliminado"}
              </pre>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
