import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, MessageSquare, History, Save } from "lucide-react";
import { listOptions } from "@/lib/crm/queries";
import { saveRecord, deleteRecord } from "@/lib/crm/crm.functions";
import { entityRelation, dateLabel, type RecordData } from "@/lib/crm/model";
import { Empty, Loading, Pager } from "./common";
import { Activity } from "./activity";
import { toast } from "sonner";
import type { FormEvent } from "react";
export function Notes({ kind, id }: { kind: "brands" | "investors"; id: string }) {
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<RecordData | null | false>(false);
  const [parent, setParent] = useState<string | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [busy, setBusy] = useState(false);
  const current = editing || null;
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const qc = useQueryClient();
  const relation = entityRelation(kind, id);
  const query = useQuery(
    listOptions({
      table: "notes",
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      entityKey: kind === "brands" ? "brand_id" : "investor_id",
      entityId: id,
      rootNotes: true,
    }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const author = (uid: string | null | undefined) =>
    profiles.data?.rows.find((p) => p.id === uid)?.display_name || "Usuario";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await save({
        data: {
          table: "notes",
          id: current?.id ?? null,
          payload: {
            ...relation,
            content: String(f.get("content") ?? "").trim(),
            parent_id: current?.parent_id ?? parent,
          },
        },
      });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setEditing(false);
      setParent(null);
      toast.success("Nota interna guardada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  }
  async function deleteNote() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { table: "notes", id: removing.id } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setRemoving(null);
    } catch {
      toast.error("No se pudo eliminar");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="font-semibold">Notas internas</h2>
          <p className="text-xs text-muted-foreground mt-1">Solo para el equipo de 300 ARGENTINA</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setParent(null);
          }}
        >
          <Plus />
          Nueva nota
        </Button>
      </div>
      <div className="panel">
        {query.isPending ? (
          <Loading />
        ) : !query.data?.rows.length ? (
          <Empty title="Sin notas internas" />
        ) : (
          <div className="divide-y">
            {query.data.rows
              .filter((n) => !n.parent_id)
              .map((n) => (
                <article key={n.id} className="p-5">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">
                        {author(n.created_by)}{" "}
                        <span className="text-muted-foreground font-normal">
                          · {dateLabel(n.created_at, true)}
                        </span>
                      </p>
                      <p className="text-sm whitespace-pre-wrap break-words mt-3">{n.content}</p>
                      {n.updated_at !== n.created_at && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Editada por {author(n.updated_by)} · {dateLabel(n.updated_at, true)}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Historial de versiones"
                        aria-label="Historial de nota"
                        onClick={() => setHistory(n.id)}
                      >
                        <History />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar nota"
                        aria-label="Editar nota"
                        onClick={() => {
                          setEditing(n);
                          setParent(null);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Eliminar nota"
                        aria-label="Eliminar nota"
                        onClick={() => setRemoving(n)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <NoteComments
                    parentId={n.id}
                    author={author}
                    onEdit={setEditing}
                    onRemove={setRemoving}
                  />
                  <Button
                    variant="link"
                    size="sm"
                    className="px-0 mt-3"
                    onClick={() => {
                      setEditing(null);
                      setParent(n.id);
                    }}
                  >
                    <MessageSquare />
                    Agregar comentario
                  </Button>
                </article>
              ))}
          </div>
        )}
        <Pager page={page} count={query.data?.count ?? 0} onChange={setPage} />
      </div>
      <Dialog
        open={editing !== false}
        onOpenChange={(v) => {
          if (!v && !busy) {
            setEditing(false);
            setParent(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100%-24px)]">
          <DialogTitle>
            {editing ? "Editar" : parent ? "Agregar comentario" : "Nueva nota interna"}
          </DialogTitle>
          <DialogDescription>
            Este contenido no se envía a la marca ni al inversor.
          </DialogDescription>
          <form onSubmit={submit} className="space-y-4">
            <textarea
              name="content"
              aria-label="Contenido de nota"
              className="field h-40"
              required
              defaultValue={current?.content ?? ""}
            />
            <Button disabled={busy} className="w-full">
              <Save />
              Guardar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!history}
        onOpenChange={(v) => {
          if (!v) setHistory(null);
        }}
      >
        <DialogContent className="max-w-4xl dialog-scroll w-[calc(100%-24px)]">
          <DialogTitle>Historial de versiones</DialogTitle>
          <DialogDescription>Autor, fecha y contenido de cada modificación.</DialogDescription>
          {history && <Activity recordId={history} />}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(v) => {
          if (!v) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogTitle>¿Eliminar {removing?.parent_id ? "comentario" : "nota"}?</DialogTitle>
          <DialogDescription>
            El historial se conserva. Los comentarios de una nota eliminada también se eliminarán.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={deleteNote}>
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function NoteComments({
  parentId,
  author,
  onEdit,
  onRemove,
}: {
  parentId: string;
  author: (id: string | null | undefined) => string;
  onEdit: (record: RecordData) => void;
  onRemove: (record: RecordData) => void;
}) {
  const [page, setPage] = useState(0);
  const query = useQuery(
    listOptions({
      table: "notes",
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      entityKey: "parent_id",
      entityId: parentId,
    }),
  );
  if (!query.data?.count) return null;
  return (
    <div>
      {query.data.rows.map((c) => (
        <div key={c.id} className="mt-4 ml-3 border-l-2 pl-4 flex justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {author(c.created_by)} · {dateLabel(c.created_at, true)}
            </p>
            <p className="text-sm mt-1 whitespace-pre-wrap break-words">{c.content}</p>
          </div>
          <div className="flex shrink-0">
            <Button
              variant="ghost"
              size="icon"
              title="Editar comentario"
              aria-label="Editar comentario"
              onClick={() => onEdit(c)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Eliminar comentario"
              aria-label="Eliminar comentario"
              onClick={() => onRemove(c)}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      ))}
      {query.data.count > 50 && <Pager page={page} count={query.data.count} onChange={setPage} />}
    </div>
  );
}
