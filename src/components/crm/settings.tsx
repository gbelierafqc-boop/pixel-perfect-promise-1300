import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Mail,
  Instagram,
  MessageCircle,
  ShieldCheck,
  Save,
  LoaderCircle,
  HardDrive,
  KeyRound,
} from "lucide-react";
import { listOptions, accessOptions } from "@/lib/crm/queries";
import { saveRecord, deleteRecord, listRecords, updateProfile } from "@/lib/crm/crm.functions";
import { tables, type RecordData } from "@/lib/crm/model";
import { PageTitle, Empty, Loading } from "./common";
import { supabase } from "@/integrations/supabase/client";
import { download } from "@/lib/crm/files";
import { zipSync, strToU8 } from "fflate";
import { toast } from "sonner";
import type { FormEvent } from "react";
export function Settings() {
  const [stage, setStage] = useState<RecordData | null | false>(false);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [busy, setBusy] = useState(false);
  const currentStage = stage || null;
  const [backupBusy, setBackupBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [stageKind, setStageKind] = useState("brand");
  const qc = useQueryClient();
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const load = useServerFn(listRecords);
  const profileSave = useServerFn(updateProfile);
  const stages = useQuery(
    listOptions({ table: "stages", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const roles = useQuery(
    listOptions({ table: "user_roles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const access = useQuery(accessOptions());
  async function submitStage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await save({
        data: {
          table: "stages",
          id: currentStage?.id ?? null,
          payload: {
            kind: currentStage?.kind ?? stageKind,
            name: String(f.get("name") ?? "").trim(),
            position: Number(f.get("position") ?? 0),
          },
        },
      });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setStage(false);
      toast.success("Etapa guardada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  }
  async function removeStage() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { table: "stages", id: removing.id } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setRemoving(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar");
    } finally {
      setBusy(false);
    }
  }
  async function submitProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await profileSave({ data: { displayName: String(f.get("display_name") ?? "") } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      toast.success("Perfil actualizado");
    } catch {
      toast.error("No se pudo actualizar tu perfil");
    } finally {
      setBusy(false);
    }
  }
  async function backup() {
    setBackupBusy(true);
    try {
      const archive: Record<string, Uint8Array> = {};
      let messages: RecordData[] = [];
      for (const table of tables) {
        setProgress(`Exportando ${table}…`);
        const rows: RecordData[] = [];
        let page = 0,
          count = 1;
        while (rows.length < count) {
          const result = await load({
            data: { table, page, search: "", status: "", sector: "", province: "" },
          });
          rows.push(...result.rows);
          count = result.count;
          if (!result.rows.length) break;
          page++;
        }
        archive[`datos/${table}.json`] = strToU8(JSON.stringify(rows, null, 2));
        if (table === "messages") messages = rows;
      }
      const paths = [
        ...new Set(messages.flatMap((m) => (m.attachment_path ? [m.attachment_path] : []))),
      ];
      for (let i = 0; i < paths.length; i++) {
        const path = paths[i];
        if (!path) continue;
        setProgress(`Descargando adjuntos ${i + 1}/${paths.length}…`);
        const { data, error } = await supabase.storage.from("crm-attachments").download(path);
        if (error) throw new Error("No se pudo descargar un adjunto. El respaldo no se generó.");
        archive[`adjuntos/${path}`] = new Uint8Array(await data.arrayBuffer());
      }
      archive["respaldo.json"] = strToU8(
        JSON.stringify(
          {
            app: "CRM 300 ARGENTINA",
            version: 1,
            exported_at: new Date().toISOString(),
            tables: [...tables],
            attachment_count: paths.length,
          },
          null,
          2,
        ),
      );
      archive["LEEME.txt"] = strToU8(
        "Respaldo confidencial de CRM 300 ARGENTINA.\nContiene datos relacionados e historiales en JSON y archivos adjuntos.\nGuardá este ZIP en un lugar privado. No incluye contraseñas ni credenciales de servicios.\nLa restauración completa requiere importar los datos con sus identificadores y relaciones respetando las restricciones de la base de datos. Consultá la documentación del proyecto.",
      );
      const zipped = zipSync(archive, { level: 6 });
      download(
        `300-argentina-respaldo-${new Date().toISOString().slice(0, 10)}.zip`,
        zipped,
        "application/zip",
      );
      toast.success("Respaldo completo descargado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo generar el respaldo");
    } finally {
      setBackupBusy(false);
      setProgress("");
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="ESPACIO DE TRABAJO"
        title="Configuración"
        description="Cuentas, etapas, canales y conservación de la información."
      />
      <section className="border-y py-6 mb-5">
        <h2 className="font-semibold mb-4 flex gap-2 items-center">
          <ShieldCheck size={18} />
          Usuarios autorizados
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {profiles.isPending ? (
            <Loading />
          ) : (
            profiles.data?.rows.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 border rounded-md p-4 bg-card"
              >
                <div>
                  <p className="font-semibold text-sm">{p.display_name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {roles.data?.rows.find((r) => r.user_id === p.id)?.role === "admin"
                      ? "Administrador"
                      : "Invitado"}
                  </p>
                </div>
                <span className="badge" data-tone="success">
                  Acceso completo
                </span>
              </div>
            ))
          )}
        </div>
      </section>
      <section className="py-5 border-b mb-5">
        <h2 className="font-semibold mb-4">Mi perfil</h2>
        <form className="flex flex-wrap gap-3 max-w-lg" onSubmit={submitProfile}>
          <input
            aria-label="Nombre de mi perfil"
            name="display_name"
            className="field flex-1 min-w-40"
            required
            maxLength={100}
            defaultValue={access.data?.profile?.display_name ?? ""}
            key={access.data?.profile?.display_name}
          />
          <Button variant="outline" disabled={busy}>
            <Save />
            Guardar
          </Button>
        </form>
        <Button variant="link" className="px-0 mt-3" asChild>
          <Link to="/reset-password">
            <KeyRound />
            Cambiar mi contraseña
          </Link>
        </Button>
      </section>
      <section className="py-5 border-b mb-5">
        <div className="flex justify-between items-center mb-4 gap-3">
          <div>
            <h2 className="font-semibold">Etapas del proceso</h2>
            <p className="text-xs text-muted-foreground mt-1">Formato y comercialización</p>
          </div>
          <Button size="sm" onClick={() => setStage(null)}>
            <Plus />
            Nueva etapa
          </Button>
        </div>
        <div className="flex gap-2 mb-4">
          <Button
            variant={stageKind === "brand" ? "secondary" : "ghost"}
            onClick={() => setStageKind("brand")}
          >
            Formato
          </Button>
          <Button
            variant={stageKind === "investor" ? "secondary" : "ghost"}
            onClick={() => setStageKind("investor")}
          >
            Ventas
          </Button>
        </div>
        <div className="grid md:grid-cols-2 gap-x-8">
          {stages.data?.rows
            .filter((s) => s.kind === stageKind)
            .map((s) => (
              <div key={s.id} className="flex items-center gap-3 py-2 border-b">
                <span className="text-xs text-muted-foreground w-5">{s.position}</span>
                <span className="text-sm flex-1">{s.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Editar etapa"
                  aria-label={`Editar etapa ${s.name}`}
                  onClick={() => setStage(s)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Eliminar etapa"
                  aria-label={`Eliminar etapa ${s.name}`}
                  onClick={() => setRemoving(s)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
        </div>
      </section>
      <section className="py-5 border-b mb-5">
        <h2 className="font-semibold mb-4">Canales de comunicación</h2>
        <div className="divide-y">
          {[
            { label: "Gmail", icon: Mail },
            { label: "Instagram Messaging", icon: Instagram },
            { label: "WhatsApp Business", icon: MessageCircle },
          ].map((c) => (
            <div key={c.label} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <span className="flex items-center gap-3 text-sm font-semibold">
                <c.icon size={19} />
                {c.label}
              </span>
              <span className="badge" data-tone="warning">
                Pendiente de configuración
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold flex gap-2 items-center">
              <HardDrive size={18} />
              Respaldo de información
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              Datos, notas, conversaciones, historial y archivos adjuntos.
            </p>
          </div>
          <Button variant="outline" onClick={backup} disabled={backupBusy}>
            {backupBusy ? <LoaderCircle className="animate-spin" /> : <Download />}Descargar
            respaldo completo
          </Button>
        </div>
        {progress && (
          <p className="text-xs text-muted-foreground mt-3" role="status">
            {progress}
          </p>
        )}
        <p className="text-xs text-muted-foreground mt-5 border-t pt-4">
          Exportación manual. No hay copias automáticas programadas. Guardá periódicamente una copia
          privada fuera del CRM.
        </p>
      </section>
      <Dialog
        open={stage !== false}
        onOpenChange={(v) => {
          if (!v) setStage(false);
        }}
      >
        <DialogContent>
          <DialogTitle>{stage ? "Editar etapa" : "Nueva etapa"}</DialogTitle>
          <DialogDescription>
            {stageKind === "brand" ? "Formato" : "Ventas"} · Los cambios de nombre se aplican a las
            fichas asociadas.
          </DialogDescription>
          <form onSubmit={submitStage} className="space-y-4">
            <label className="field-label">
              Nombre
              <input
                className="field mt-2"
                name="name"
                required
                defaultValue={currentStage?.name ?? ""}
              />
            </label>
            <label className="field-label">
              Orden
              <input
                className="field mt-2"
                name="position"
                type="number"
                min="0"
                required
                defaultValue={currentStage?.position ?? (stages.data?.count ?? 0) + 1}
              />
            </label>
            <Button className="w-full" disabled={busy}>
              <Save />
              Guardar etapa
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(v) => {
          if (!v) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogTitle>¿Eliminar {removing?.name}?</DialogTitle>
          <DialogDescription>
            Solo se pueden eliminar etapas que no tengan fichas asociadas.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={removeStage}>
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
