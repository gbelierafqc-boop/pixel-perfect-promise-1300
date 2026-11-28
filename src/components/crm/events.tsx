import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  List,
  Grid2X2,
} from "lucide-react";
import { listOptions } from "@/lib/crm/queries";
import { saveRecord, deleteRecord } from "@/lib/crm/crm.functions";
import { dateLabel, type RecordData } from "@/lib/crm/model";
import { PageTitle, Empty, Loading, Pager, Status } from "./common";
import { Editor } from "./editor";
import { toast } from "sonner";
export function Events({ table }: { table: "tasks" | "meetings" }) {
  const [page, setPage] = useState(0);
  const [editor, setEditor] = useState<RecordData | null | false>(false);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState(() => new Date());
  const [view, setView] = useState<"list" | "month">("list");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const query = useQuery(
    listOptions({ table, page, search: "", status, sector: "", province: "", ...(view==='month'?{dateFrom:new Date(month.getFullYear(),month.getMonth(),1).toISOString(),dateTo:new Date(month.getFullYear(),month.getMonth()+1,1).toISOString()}: {}) }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const isTask = table === "tasks";
  const assigned = (id: string | undefined | null) =>
    profiles.data?.rows.find((p) => p.id === id)?.display_name || "Sin asignar";
  async function complete(r: RecordData) {
    try {
      await save({
        data: { table, id: r.id, payload: { status: isTask ? "Completada" : "Realizada" } },
      });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success("Estado actualizado");
    } catch {
      toast.error("No se pudo actualizar");
    }
  }
  async function confirmRemove() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { table, id: removing.id } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setRemoving(null);
    } catch {
      toast.error("No se pudo eliminar");
    } finally {
      setBusy(false);
    }
  }
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  return (
    <>
      <PageTitle
        eyebrow="ORGANIZACIÓN"
        title={isTask ? "Tareas y seguimientos" : "Calendario"}
        description={
          isTask ? "El próximo paso de cada oportunidad." : "Reuniones de Formato y Ventas."
        }
        actions={
          <Button onClick={() => setEditor(null)}>
            <Plus />
            {isTask ? "Nueva tarea" : "Nueva reunión"}
          </Button>
        }
      />
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <select
          aria-label="Filtrar estado"
          className="field w-auto"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Todos los estados</option>
          {(isTask
            ? ["Pendiente", "En curso", "Completada"]
            : ["Pendiente", "Realizada", "Cancelada"]
          ).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {!isTask && (
          <div className="flex border rounded-md">
            <Button
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon"
              title="Vista de lista"
              aria-label="Vista de lista"
              onClick={() => setView("list")}
            >
              <List />
            </Button>
            <Button
              variant={view === "month" ? "secondary" : "ghost"}
              size="icon"
              title="Vista mensual"
              aria-label="Vista mensual"
              onClick={() => setView("month")}
            >
              <Grid2X2 />
            </Button>
          </div>
        )}
      </div>
      <div className="panel overflow-hidden">
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <Empty title="No se pudo consultar la agenda" />
        ) : view === "month" ? (
          <>
            <div className="flex justify-between items-center p-4">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Mes anterior"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              >
                <ChevronLeft />
              </Button>
              <h2 className="font-semibold capitalize">
                {month.toLocaleDateString("es-AR", { month: "long", year: "numeric" })}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Mes siguiente"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              >
                <ChevronRight />
              </Button>
            </div>
            <div className="calendar-grid bg-secondary">
              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
                <span
                  key={d}
                  className="text-xs text-center py-3 font-semibold text-muted-foreground"
                >
                  {d}
                </span>
              ))}
            </div>
            <div className="calendar-grid">
              {Array.from({ length: offset + days }, (_, i) => {
                const day = i - offset + 1;
                const events = query.data.rows.filter((r) => {
                  const d = new Date(r.starts_at ?? "");
                  return (
                    d.getDate() === day &&
                    d.getMonth() === month.getMonth() &&
                    d.getFullYear() === month.getFullYear()
                  );
                });
                return (
                  <div key={i} className="calendar-day">
                    {day > 0 && (
                      <>
                        <span className="text-muted-foreground text-xs">{day}</span>
                        {events.map((r) => (
                          <Button
                            key={r.id}
                            variant="secondary"
                            className="calendar-event w-full h-auto p-1 mt-1 text-xs justify-start"
                            onClick={() => setEditor(r)}
                          >
                            {r.title}
                          </Button>
                        ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : !query.data.rows.length ? (
          <Empty
            title={isTask ? "Todo al día" : "No hay reuniones registradas"}
            action={() => setEditor(null)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>{isTask ? "Tarea" : "Reunión"}</th>
                  <th>{isTask ? "Vencimiento" : "Fecha y hora"}</th>
                  <th>Responsable</th>
                  {isTask && <th>Prioridad</th>}
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {query.data.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <p className="font-semibold">{r.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 max-w-sm truncate">
                        {r.description || r.location}
                      </p>
                    </td>
                    <td className="whitespace-nowrap">
                      <span
                        className={
                          isTask &&
                          r.status !== "Completada" &&
                          new Date(r.due_at ?? "").getTime() < Date.now()
                            ? "text-destructive"
                            : ""
                        }
                      >
                        {dateLabel(r.due_at ?? r.starts_at, true)}
                      </span>
                    </td>
                    <td>{assigned(r.assignee_id)}</td>
                    {isTask && (
                      <td>
                        <span className="badge" data-tone={r.priority === "Alta" ? "primary" : ""}>
                          {r.priority}
                        </span>
                      </td>
                    )}
                    <td>
                      <Status value={r.status} />
                    </td>
                    <td>
                      <div className="flex">
                        {r.status !== (isTask ? "Completada" : "Realizada") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title={isTask ? "Completar tarea" : "Marcar realizada"}
                            aria-label={`Completar ${r.title}`}
                            onClick={() => complete(r)}
                          >
                            <Check />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          aria-label={`Editar ${r.title}`}
                          onClick={() => setEditor(r)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Eliminar"
                          aria-label={`Eliminar ${r.title}`}
                          onClick={() => setRemoving(r)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} count={query.data?.count ?? 0} onChange={setPage} />
      </div>
      {editor !== false && (
        <Editor
          key={editor?.id ?? "new"}
          table={table}
          {...(editor ? { record: editor } : {})}
          open
          onClose={() => setEditor(false)}
        />
      )}
      <Dialog
        open={!!removing}
        onOpenChange={(v) => {
          if (!v) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogTitle>¿Eliminar {removing?.title}?</DialogTitle>
          <DialogDescription>La acción quedará registrada en el historial.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmRemove} disabled={busy}>
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
