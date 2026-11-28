import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Plus,
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  ArrowUpRight,
  Building2,
  UsersRound,
  Trash2,
  Pencil,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listOptions } from "@/lib/crm/queries";
import { listRecords, deleteRecord, importRecords } from "@/lib/crm/crm.functions";
import {
  brandFields,
  investorFields,
  dateLabel,
  money,
  type RecordData,
  type JsonValue,
} from "@/lib/crm/model";
import { readSheet, importPayload, exportSheet } from "@/lib/crm/files";
import { toast } from "sonner";
import { Editor } from "./editor";
import { PageTitle, Empty, Status, Pager, Loading, EntityMark } from "./common";
export function Records({ kind }: { kind: "brands" | "investors" }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [province, setProvince] = useState("");
  const [sector, setSector] = useState("");
  const [minBranches, setMinBranches] = useState("");
  const [contactFrom, setContactFrom] = useState("");
  const [contactTo, setContactTo] = useState("");
  const [filters, setFilters] = useState(false);
  const [editor, setEditor] = useState<RecordData | null | false>(false);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [busy, setBusy] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"skip" | "update">("skip");
  const [format, setFormat] = useState<"csv" | "xlsx">("xlsx");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const remove = useServerFn(deleteRecord);
  const load = useServerFn(listRecords);
  const importer = useServerFn(importRecords);
  const isBrand = kind === "brands";
  const fields = isBrand ? brandFields : investorFields;
  const params = {
    table: kind,
    page,
    search,
    status,
    sector: isBrand ? sector : "",
    province,
    ...(isBrand && minBranches ? { minBranches: Number(minBranches) } : {}),
    ...(contactFrom ? { contactFrom } : {}),
    ...(contactTo ? { contactTo } : {}),
  };
  const query = useQuery(listOptions(params));
  const stages = useQuery(
    listOptions({ table: "stages", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  async function exportData() {
    setBusy(true);
    try {
      const all: RecordData[] = [];
      let p = 0;
      let count = 1;
      while (all.length < count) {
        const result = await load({ data: { ...params, page: p } });
        all.push(...result.rows);
        count = result.count;
        if (!result.rows.length) break;
        p++;
      }
      await exportSheet(all, fields, isBrand ? "marcas" : "inversores", format);
      toast.success("Exportación descargada");
    } catch {
      toast.error("No se pudo exportar");
    } finally {
      setBusy(false);
    }
  }
  async function chooseFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const parsed = await readSheet(file);
      if (!parsed.length) throw new Error("El archivo está vacío.");
      if (parsed.length > 2000) throw new Error("Dividí el archivo en lotes de hasta 2.000 filas.");
      setRows(parsed);
      const columns = Object.keys(parsed[0] ?? {});
      const m: Record<string, string> = {};
      fields.forEach((f) => {
        m[f.key] =
          columns.find(
            (c) => c.toLowerCase() === f.label.toLowerCase() || c.toLowerCase() === f.key,
          ) ?? "";
      });
      setMapping(m);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo leer el archivo");
    } finally {
      setBusy(false);
    }
  }
  const validation = rows.map((r, i) => {
    try {
      return {
        index: i + 2,
        payload: importPayload(
          r,
          fields,
          mapping,
          isBrand ? "Nueva candidata" : "Nuevo interesado",
        ),
        error: "",
      };
    } catch (err) {
      return {
        index: i + 2,
        payload: null,
        error: err instanceof Error ? err.message : "Fila inválida",
      };
    }
  });
  const errors = validation.filter((v) => v.error);
  async function importData() {
    setBusy(true);
    try {
      const payloads = validation.flatMap((v) => (v.payload ? [v.payload] : []));
      const result = await importer({ data: { table: kind, rows: payloads, mode } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success(
        `${result.inserted} creados · ${result.updated} actualizados · ${result.skipped} omitidos`,
      );
      setImportOpen(false);
      setRows([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo importar");
    } finally {
      setBusy(false);
    }
  }
  async function confirmRemove() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { table: kind, id: removing.id } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setRemoving(null);
      toast.success("Registro eliminado; se conservó su historial.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar");
    } finally {
      setBusy(false);
    }
  }
  function openRecord(id: string) {
    if (isBrand) navigate({ to: "/marcas/$id", params: { id } });
    else navigate({ to: "/inversores/$id", params: { id } });
  }
  return (
    <>
      <PageTitle
        eyebrow={isBrand ? "ÁREA DE FORMATO" : "ÁREA DE VENTAS"}
        title={isBrand ? "Marcas" : "Inversores"}
        description={
          isBrand
            ? "Relaciones que se convierten en franquicias."
            : "Personas e intereses, oportunidades de inversión."
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload />
              Importar
            </Button>
            <div className="flex">
              <select
                aria-label="Formato de exportación"
                className="field w-20 rounded-r-none h-9 text-xs"
                value={format}
                onChange={(e) => setFormat(e.target.value === "csv" ? "csv" : "xlsx")}
              >
                <option value="xlsx">Excel</option>
                <option value="csv">CSV</option>
              </select>
              <Button
                variant="outline"
                className="rounded-l-none"
                onClick={exportData}
                disabled={busy}
              >
                <Download />
                Exportar
              </Button>
            </div>
            <Button onClick={() => setEditor(null)}>
              <Plus />
              {isBrand ? "Nueva marca" : "Nuevo inversor"}
            </Button>
          </>
        }
      />
      <div className="flex gap-6 border-b mb-6 text-sm">
        <span className="border-b-2 border-primary pb-3 font-semibold">
          {isBrand ? "Todas las marcas" : "Todos los inversores"}{" "}
          <span className="badge ml-2">{query.data?.count ?? 0}</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
          <input
            aria-label={isBrand ? "Buscar marcas" : "Buscar inversores"}
            className="field pl-9"
            placeholder={isBrand ? "Buscar por nombre de marca…" : "Buscar por nombre…"}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <select
          className="field w-auto max-w-full"
          aria-label="Filtrar por estado"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Todos los estados</option>
          {stages.data?.rows
            .filter((s) => s.kind === (isBrand ? "brand" : "investor"))
            .map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
        </select>
        <Button variant="outline" onClick={() => setFilters(!filters)}>
          <SlidersHorizontal />
          Filtros
        </Button>
      </div>
      {filters && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5 border-y py-4">
          {isBrand && (
            <div>
              <label className="field-label" htmlFor="filter-sector">
                Rubro
              </label>
              <input
                id="filter-sector"
                className="field"
                value={sector}
                onChange={(e) => {
                  setSector(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="filter-province">
              Provincia
            </label>
            <input
              id="filter-province"
              className="field"
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                setPage(0);
              }}
            />
          </div>
          {isBrand && (
            <>
              <div>
                <label className="field-label" htmlFor="branches">
                  Sucursales propias desde
                </label>
                <input
                  id="branches"
                  className="field"
                  type="number"
                  min="0"
                  value={minBranches}
                  onChange={(e) => {
                    setMinBranches(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="from">
                  Contacto desde
                </label>
                <input
                  id="from"
                  className="field"
                  type="date"
                  value={contactFrom}
                  onChange={(e) => {
                    setContactFrom(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="to">
                  Contacto hasta
                </label>
                <input
                  id="to"
                  className="field"
                  type="date"
                  value={contactTo}
                  onChange={(e) => {
                    setContactTo(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}
      <div className="panel overflow-hidden">
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <div className="empty">
            <p role="alert">No se pudo cargar el listado.</p>
            <Button variant="outline" onClick={() => query.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : !query.data.rows.length ? (
          <Empty
            title={
              search || status || province
                ? "No hay coincidencias"
                : isBrand
                  ? "Tu próxima marca empieza acá"
                  : "Todavía no hay inversores"
            }
            action={() => setEditor(null)}
          >
            {isBrand ? "No hay marcas registradas." : "No hay personas registradas."}
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>{isBrand ? "Marca / Rubro" : "Inversor / Ciudad"}</th>
                  <th>Provincia</th>
                  <th>{isBrand ? "Sucursales" : "Capital disponible"}</th>
                  <th>Estado</th>
                  <th>{isBrand ? "Primer contacto" : "Ingreso"}</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {query.data.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <EntityMark name={r.name} />
                        <div>
                          <Button
                            variant="link"
                            className="p-0 h-auto text-foreground font-semibold"
                            onClick={() => openRecord(r.id)}
                          >
                            {r.name}
                          </Button>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {isBrand ? r.sector || "Sin rubro" : r.city || "Sin ciudad"}
                            {r.in_sales && <span className="ml-2 text-success">· En Ventas</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>{r.province || "—"}</td>
                    <td>
                      {isBrand
                        ? `${r.own_branches ?? 0} propias · ${r.franchises ?? 0} franquicias`
                        : money(r.capital)}
                    </td>
                    <td>
                      <Status value={r.status} />
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground">
                      {dateLabel(isBrand ? r.first_contact : r.created_at)}
                    </td>
                    <td>
                      <div className="flex">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Abrir ficha"
                          aria-label={`Abrir ${r.name}`}
                          onClick={() => openRecord(r.id)}
                        >
                          <ArrowUpRight />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          aria-label={`Editar ${r.name}`}
                          onClick={() => setEditor(r)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Eliminar"
                          aria-label={`Eliminar ${r.name}`}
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
          table={kind}
          {...(editor ? { record: editor } : {})}
          open
          onClose={() => setEditor(false)}
          onSaved={openRecord}
        />
      )}
      <Dialog
        open={!!removing}
        onOpenChange={(v) => {
          if (!v) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogTitle>¿Eliminar {removing?.name}?</DialogTitle>
          <DialogDescription>
            Se eliminarán también sus contactos, conversaciones y notas asociados. El historial de
            modificaciones se conserva.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmRemove} disabled={busy}>
              Eliminar registro
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="dialog-scroll max-w-3xl w-[calc(100%-24px)]">
          <DialogTitle>Importar {isBrand ? "marcas" : "inversores"}</DialogTitle>
          <DialogDescription>Excel (.xlsx) o CSV · Vista previa antes de guardar</DialogDescription>
          <input
            aria-label="Archivo a importar"
            type="file"
            accept=".csv,.xlsx"
            className="field h-auto"
            onChange={(e) => chooseFile(e.target.files?.[0])}
          />
          {!!rows.length && (
            <>
              <p className="text-sm font-semibold">{rows.length} filas encontradas</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {fields.map((f) => (
                  <div key={f.key}>
                    <label className="field-label">
                      {f.label}
                      {f.required ? " *" : ""}
                    </label>
                    <select
                      className="field"
                      aria-label={`Columna para ${f.label}`}
                      value={mapping[f.key] ?? ""}
                      onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                    >
                      <option value="">Sin importar</option>
                      {Object.keys(rows[0] ?? {}).map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="overflow-auto">
                <table className="crm-table">
                  <thead>
                    <tr>
                      {Object.keys(rows[0] ?? {})
                        .slice(0, 4)
                        .map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        {Object.values(r)
                          .slice(0, 4)
                          .map((v, j) => (
                            <td key={j}>{v}</td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="field-label">
                Si el nombre ya existe
                <select
                  className="field mt-2"
                  value={mode}
                  onChange={(e) => setMode(e.target.value === "update" ? "update" : "skip")}
                >
                  <option value="skip">Omitir el duplicado</option>
                  <option value="update">Actualizar la ficha existente</option>
                </select>
              </label>
              {errors.length > 0 && (
                <div role="alert" className="text-sm text-destructive">
                  {errors.slice(0, 8).map((v) => (
                    <p key={v.index}>
                      Fila {v.index}: {v.error}
                    </p>
                  ))}
                  {errors.length > 8 && <p>Y {errors.length - 8} errores más.</p>}
                </div>
              )}
              <Button onClick={importData} disabled={busy || errors.length > 0}>
                {busy ? <LoaderCircle className="animate-spin" /> : <Upload />}Confirmar importación
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
