import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Mail,
  Instagram,
  MessageCircle,
  Plus,
  Store,
  ExternalLink,
  Unlink,
  CalendarDays,
  Check,
} from "lucide-react";
import { recordOptions, listOptions } from "@/lib/crm/queries";
import { saveRecord, deleteRecord } from "@/lib/crm/crm.functions";
import {
  brandFields,
  investorFields,
  fieldValue,
  entityRelation,
  dateLabel,
  type RecordData,
  type Table,
} from "@/lib/crm/model";
import { PageTitle, Status, Empty, Loading, EntityMark, Pager } from "./common";
import { Editor } from "./editor";
import { Communications } from "./communications";
import { Notes } from "./notes";
import { Activity } from "./activity";
import { toast } from "sonner";
export function Detail({ kind, id }: { kind: "brands" | "investors"; id: string }) {
  const [tab, setTab] = useState("information");
  const [channel, setChannel] = useState("email");
  const [editor, setEditor] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const query = useQuery(recordOptions(kind, id));
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isBrand = kind === "brands";
  async function transfer() {
    setBusy(true);
    try {
      await save({ data: { table: "brands", id, payload: { in_sales: !query.data?.in_sales } } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success(
        query.data?.in_sales
          ? "Marca retirada del catálogo de Ventas"
          : "Marca disponible en Ventas; se conserva toda la información.",
      );
    } catch {
      toast.error("No se pudo actualizar");
    } finally {
      setBusy(false);
    }
  }
  async function deleteEntity() {
    setBusy(true);
    try {
      await remove({ data: { table: kind, id } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      await navigate({ to: isBrand ? "/marcas" : "/inversores" });
      toast.success("Ficha eliminada; se conservó su historial.");
    } catch {
      toast.error("No se pudo eliminar la ficha");
    } finally {
      setBusy(false);
    }
  }
  if (query.isPending) return <Loading />;
  if (query.isError || !query.data) return <Empty title="La ficha no está disponible" />;
  const record = query.data;
  const fields = isBrand ? brandFields : investorFields;
  const tabs = [
    ["information", "Información"],
    ["contacts", "Contactos"],
    ["conversations", "Conversaciones"],
    ["notes", "Notas internas"],
    ["relations", isBrand ? "Inversores vinculados" : "Marcas de interés"],
    ["meetings", "Reuniones y tareas"],
    ["activity", "Actividad"],
  ];
  return (
    <>
      <Link
        to={isBrand ? "/marcas" : "/inversores"}
        className="text-sm flex items-center gap-2 text-muted-foreground mb-6"
      >
        <ArrowLeft size={15} />
        Volver a {isBrand ? "marcas" : "inversores"}
      </Link>
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div className="flex gap-4 items-center">
          <EntityMark name={record.name} />
          <div>
            <p className="eyebrow mb-1">
              {isBrand ? "FICHA DE MARCA · FORMATO" : "FICHA DE INVERSOR · VENTAS"}
            </p>
            <h1 className="page-heading break-words">{record.name}</h1>
            <p className="text-sm text-muted-foreground mt-2">
              {record.sector || record.city || "300 ARGENTINA"}
              {record.province ? ` · ${record.province}` : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditor(true)}>
            <Pencil />
            Editar ficha
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Eliminar ficha"
            title="Eliminar ficha"
            onClick={() => setRemoveOpen(true)}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 mt-5">
        <Status value={record.status} />
        {isBrand && (
          <span className="badge" data-tone={record.in_sales ? "success" : ""}>
            {record.in_sales ? "Formato + Ventas" : "Área de Formato"}
          </span>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          Actualizada: {dateLabel(record.updated_at, true)}
        </span>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-3 border-y py-4 mt-5">
        <div className="flex gap-2">
          {[
            { key: "email", name: "Correo electrónico", icon: Mail },
            { key: "instagram", name: "Instagram", icon: Instagram },
            { key: "whatsapp", name: "WhatsApp Business", icon: MessageCircle },
          ].map((c) => (
            <Button
              key={c.key}
              variant="outline"
              size="icon"
              title={`${c.name} · Registro manual`}
              aria-label={`Historial de ${c.name}`}
              onClick={() => {
                setChannel(c.key);
                setTab("conversations");
              }}
            >
              <c.icon />
            </Button>
          ))}
          <span className="text-xs text-muted-foreground self-center ml-2 hidden sm:block">
            Canales de contacto
          </span>
        </div>
        {isBrand && (
          <Button variant="outline" size="sm" onClick={transfer} disabled={busy}>
            <Store />
            {record.in_sales ? "Retirar de Ventas" : "Disponible para Ventas"}
          </Button>
        )}
      </div>
      <div className="flex gap-5 overflow-x-auto mb-6 border-b">
        {tabs.map(([key, label]) => (
          <Button
            key={key}
            variant="ghost"
            className="detail-tab h-auto"
            data-active={tab === key}
            onClick={() => setTab(key ?? "information")}
          >
            {label}
          </Button>
        ))}
      </div>
      {tab === "information" && (
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-5">
          {fields.map((f) => (
            <div
              key={f.key}
              className={f.type === "textarea" ? "md:col-span-2 border-b pb-4" : "border-b pb-4"}
            >
              <p className="text-xs text-muted-foreground mb-1.5">{f.label}</p>
              <p className="text-sm whitespace-pre-wrap break-words font-medium">
                {fieldValue(record, f.key) || "—"}
              </p>
            </div>
          ))}
        </div>
      )}
      {tab === "conversations" && (
        <Communications kind={kind} id={id} channel={channel} onChannel={setChannel} />
      )}{" "}
      {tab === "notes" && <Notes kind={kind} id={id} />}{" "}
      {tab === "activity" && <EntityActivity kind={kind} id={id} />}{" "}
      {tab === "contacts" && <RelatedRecords table="contacts" kind={kind} id={id} />}{" "}
      {tab === "meetings" && (
        <div className="space-y-6">
          <RelatedRecords table="meetings" kind={kind} id={id} />
          <RelatedRecords table="tasks" kind={kind} id={id} />
        </div>
      )}{" "}
      {tab === "relations" && <Relations kind={kind} id={id} />}
      {editor && <Editor table={kind} record={record} open onClose={() => setEditor(false)} />}
      <Dialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <DialogContent>
          <DialogTitle>¿Eliminar {record.name}?</DialogTitle>
          <DialogDescription>
            Se eliminará la ficha y sus contactos, conversaciones y notas. Se conserva el historial
            de modificaciones.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoveOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={deleteEntity}>
              Eliminar ficha
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
function RelatedRecords({
  table,
  kind,
  id,
}: {
  table: "contacts" | "meetings" | "tasks";
  kind: "brands" | "investors";
  id: string;
}) {
  const [page, setPage] = useState(0);
  const [editor, setEditor] = useState<RecordData | null | false>(false);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const remove = useServerFn(deleteRecord);
  const query = useQuery(
    listOptions({
      table,
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      entityKey: kind === "brands" ? "brand_id" : "investor_id",
      entityId: id,
    }),
  );
  const label = table === "contacts" ? "Contactos" : table === "meetings" ? "Reuniones" : "Tareas";
  const singular = table === "contacts" ? "contacto" : table === "meetings" ? "reunión" : "tarea";
  async function deleteItem() {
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
  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold">{label}</h2>
        <Button size="sm" onClick={() => setEditor(null)}>
          <Plus />
          Agregar {singular}
        </Button>
      </div>
      <div className="panel">
        {query.isPending ? (
          <Loading />
        ) : !query.data?.rows.length ? (
          <Empty title={`Sin ${label.toLowerCase()} registrados`} />
        ) : (
          <div className="divide-y">
            {query.data.rows.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <p className="font-semibold text-sm">{r.name ?? r.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {table === "contacts"
                      ? [r.position, r.email, r.phone].filter(Boolean).join(" · ")
                      : dateLabel(r.starts_at ?? r.due_at, true)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {r.status && <Status value={r.status} />}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar ${singular}`}
                    onClick={() => setEditor(r)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Eliminar ${singular}`}
                    onClick={() => setRemoving(r)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pager page={page} count={query.data?.count ?? 0} onChange={setPage} />
      </div>
      {editor !== false && (
        <Editor
          key={editor?.id ?? "new"}
          table={table}
          relation={entityRelation(kind, id)}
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
          <DialogTitle>¿Eliminar {singular}?</DialogTitle>
          <DialogDescription>Se conservará el registro de esta modificación.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={deleteItem}>
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
function Relations({ kind, id }: { kind: "brands" | "investors"; id: string }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const opposite = kind === "brands" ? "investors" : "brands";
  const targets = useQuery(
    listOptions({ table: opposite, page: 0, search, status: "", sector: "", province: "" }),
  );
  const links = useQuery(
    listOptions({
      table: "brand_investors",
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      entityKey: kind === "brands" ? "brand_id" : "investor_id",
      entityId: id,
    }),
  );
  async function link() {
    if (!selected) return;
    setBusy(true);
    try {
      await save({
        data: {
          table: "brand_investors",
          id: null,
          payload:
            kind === "brands"
              ? { brand_id: id, investor_id: selected }
              : { brand_id: selected, investor_id: id },
        },
      });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setSelected("");
      toast.success("Fichas vinculadas sin duplicación");
    } catch {
      toast.error("No se pudo vincular. Revisá si la relación ya existe.");
    } finally {
      setBusy(false);
    }
  }
  async function unlink(linkId: string) {
    setBusy(true);
    try {
      await remove({ data: { table: "brand_investors", id: linkId } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
    } catch {
      toast.error("No se pudo desvincular");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2 className="font-semibold mb-4">
        {kind === "brands" ? "Inversores vinculados" : "Marcas de interés"}
      </h2>
      <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 mb-5">
        <input
          className="field"
          aria-label="Buscar ficha para vincular"
          placeholder="Buscar por nombre…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelected("");
          }}
        />
        <select
          className="field"
          aria-label="Ficha a vincular"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Seleccionar {opposite === "brands" ? "marca" : "inversor"}</option>
          {targets.data?.rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <Button onClick={link} disabled={!selected || busy}>
          <Plus />
          Vincular
        </Button>
      </div>
      <div className="panel">
        {links.isPending ? (
          <Loading />
        ) : !links.data?.rows.length ? (
          <Empty title="Sin fichas vinculadas" />
        ) : (
          <div className="divide-y">
            {links.data.rows.map((r) => (
              <LinkedRow
                key={r.id}
                record={r}
                opposite={opposite}
                onUnlink={() => unlink(r.id)}
                busy={busy}
              />
            ))}
          </div>
        )}
        <Pager page={page} count={links.data?.count ?? 0} onChange={setPage} />
      </div>
    </>
  );
}
function LinkedRow({
  record,
  opposite,
  onUnlink,
  busy,
}: {
  record: RecordData;
  opposite: "brands" | "investors";
  onUnlink: () => void;
  busy: boolean;
}) {
  const id = opposite === "brands" ? record.brand_id : record.investor_id;
  const row = useQuery({ ...recordOptions(opposite, id ?? ""), enabled: !!id });
  return (
    <div className="p-4 flex justify-between items-center gap-3">
      <div className="flex items-center gap-3">
        <EntityMark name={row.data?.name} />
        {id &&
          (opposite === "brands" ? (
            <Link
              to="/marcas/$id"
              params={{ id }}
              className="font-semibold text-sm hover:text-primary"
            >
              {row.data?.name ?? "Cargando marca…"}
            </Link>
          ) : (
            <Link
              to="/inversores/$id"
              params={{ id }}
              className="font-semibold text-sm hover:text-primary"
            >
              {row.data?.name ?? "Cargando inversor…"}
            </Link>
          ))}
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Desvincular ficha"
        title="Desvincular ficha"
        onClick={onUnlink}
        disabled={busy}
      >
        <Unlink />
      </Button>
    </div>
  );
}
function EntityActivity({ kind, id }: { kind: "brands" | "investors"; id: string }) {
  return <Activity recordId={id} />;
}
