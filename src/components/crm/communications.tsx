import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Mail,
  Instagram,
  MessageCircle,
  Plus,
  Paperclip,
  Trash2,
  Pencil,
  ArrowDownLeft,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";
import { listOptions } from "@/lib/crm/queries";
import { saveRecord, deleteRecord } from "@/lib/crm/crm.functions";
import {
  entityRelation,
  dateLabel,
  channelNames,
  type RecordData,
  type JsonValue,
} from "@/lib/crm/model";
import { supabase } from "@/integrations/supabase/client";
import { Empty, Loading, Pager } from "./common";
import { toast } from "sonner";
import type { FormEvent } from "react";
export function Communications({
  kind,
  id,
  channel,
  onChannel,
}: {
  kind: "brands" | "investors";
  id: string;
  channel: string;
  onChannel: (channel: string) => void;
}) {
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<RecordData | null | false>(false);
  const [removing, setRemoving] = useState<RecordData | null>(null);
  const [busy, setBusy] = useState(false);
  const current = editing || null;
  const qc = useQueryClient();
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const relation = entityRelation(kind, id);
  const relationQuery = {
    entityKey: kind === "brands" ? ("brand_id" as const) : ("investor_id" as const),
    entityId: id,
  };
  const conversations = useQuery(
    listOptions({
      table: "conversations",
      page: 0,
      search: "",
      status: "",
      sector: "",
      province: "",
      ...relationQuery,
    }),
  );
  const conversation = conversations.data?.rows.find((c) => c.channel === channel);
  const contacts = useQuery(
    listOptions({
      table: "contacts",
      page: 0,
      search: "",
      status: "",
      sector: "",
      province: "",
      ...relationQuery,
    }),
  );
  const profiles = useQuery(
    listOptions({ table: "profiles", page: 0, search: "", status: "", sector: "", province: "" }),
  );
  const messages = useQuery({
    ...listOptions({
      table: "messages",
      page,
      search: "",
      status: "",
      sector: "",
      province: "",
      ...(conversation ? { entityKey: "conversation_id" as const, entityId: conversation.id } : {}),
    }),
    enabled: !!conversation,
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    let uploaded: string | null = null;
    try {
      let conversationId = conversation?.id;
      if (!conversationId) {
        const result = await save({
          data: { table: "conversations", id: null, payload: { ...relation, channel } },
        });
        conversationId = result.id ?? undefined;
      }
      if (!conversationId) throw new Error("No se pudo crear la conversación");
      const payload: Record<string, JsonValue> = {
        conversation_id: conversationId,
        content: String(f.get("content") ?? "").trim(),
        direction: String(f.get("direction") ?? "sent"),
        occurred_at: new Date(String(f.get("occurred_at") ?? "")).toISOString(),
        contact_id: String(f.get("contact_id") ?? "") || null,
      };
      const file = f.get("attachment");
      if (file instanceof File && file.size) {
        if (file.size > 10 * 1024 * 1024) throw new Error("El archivo supera 10 MB.");
        const path = `${conversationId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("crm-attachments").upload(path, file);
        if (error) throw new Error("No se pudo guardar el adjunto.");
        uploaded = path;
        payload["attachment_path"] = path;
        payload["attachment_name"] = file.name;
      } else if (editing) {
        payload["attachment_path"] = editing.attachment_path ?? null;
        payload["attachment_name"] = editing.attachment_name ?? null;
      }
      await save({ data: { table: "messages", id: current?.id ?? null, payload } });
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setEditing(false);
      toast.success("Mensaje registrado; no se realizó un envío externo.");
    } catch (err) {
      if (uploaded) await supabase.storage.from("crm-attachments").remove([uploaded]);
      toast.error(err instanceof Error ? err.message : "No se pudo registrar el mensaje");
    } finally {
      setBusy(false);
    }
  }
  async function deleteMessage() {
    if (!removing) return;
    setBusy(true);
    try {
      await remove({ data: { table: "messages", id: removing.id } });
      if (removing.attachment_path)
        await supabase.storage.from("crm-attachments").remove([removing.attachment_path]);
      await qc.invalidateQueries({ queryKey: ["crm"] });
      setRemoving(null);
    } catch {
      toast.error("No se pudo eliminar el mensaje");
    } finally {
      setBusy(false);
    }
  }
  async function openAttachment(r: RecordData) {
    if (!r.attachment_path) return;
    const { data, error } = await supabase.storage
      .from("crm-attachments")
      .createSignedUrl(r.attachment_path, 60);
    if (error) {
      toast.error("No se pudo abrir el archivo");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }
  const toLocal = (v: string | undefined) => {
    const d = v ? new Date(v) : new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  return (
    <>
      <div className="flex flex-wrap justify-between gap-3 mb-5">
        <div className="flex gap-2">
          {[
            { key: "email", icon: Mail },
            { key: "instagram", icon: Instagram },
            { key: "whatsapp", icon: MessageCircle },
          ].map((c) => (
            <Button
              key={c.key}
              variant={channel === c.key ? "secondary" : "outline"}
              title={channelNames[c.key]}
              aria-label={channelNames[c.key]}
              onClick={() => {
                onChannel(c.key);
                setPage(0);
              }}
            >
              <c.icon />
              <span className="hidden sm:inline">
                {c.key === "email" ? "Correo" : c.key === "whatsapp" ? "WhatsApp" : "Instagram"}
              </span>
            </Button>
          ))}
        </div>
        <Button onClick={() => setEditing(null)}>
          <Plus />
          Registrar mensaje
        </Button>
      </div>
      <div className="border-y py-3 mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold">{channelNames[channel]}</span>
        <span className="badge" data-tone="warning">
          Pendiente de configuración · Registro manual
        </span>
      </div>
      <div className="panel">
        {conversations.isPending || (conversation && messages.isPending) ? (
          <Loading />
        ) : !conversation || !messages.data?.rows.length ? (
          <Empty title="Sin conversaciones registradas" />
        ) : (
          <div className="p-5 space-y-4">
            {messages.data.rows.map((r) => (
              <article key={r.id} className="border-b last:border-b-0 pb-4">
                <div className="flex items-center gap-2 mb-2">
                  {r.direction === "sent" ? (
                    <ArrowUpRight size={16} className="text-primary" />
                  ) : (
                    <ArrowDownLeft size={16} className="text-success" />
                  )}
                  <span className="text-sm font-semibold">
                    {r.direction === "sent" ? "Enviado" : "Recibido"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {dateLabel(r.occurred_at, true)}
                  </span>
                  <div className="ml-auto flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Editar mensaje"
                      title="Editar mensaje"
                      onClick={() => setEditing(r)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Eliminar mensaje"
                      title="Eliminar mensaje"
                      onClick={() => setRemoving(r)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <p className="text-sm whitespace-pre-wrap break-words">{r.content}</p>
                <div className="flex gap-3 flex-wrap text-xs text-muted-foreground mt-3">
                  <span>
                    {contacts.data?.rows.find((c) => c.id === r.contact_id)?.name ||
                      "Contacto principal"}
                  </span>
                  <span>
                    Registró:{" "}
                    {profiles.data?.rows.find((p) => p.id === r.created_by)?.display_name ||
                      "Usuario"}
                  </span>
                </div>
                {r.attachment_path && (
                  <Button
                    variant="link"
                    className="text-xs p-0 mt-2 h-auto"
                    onClick={() => openAttachment(r)}
                  >
                    <Paperclip />
                    {r.attachment_name || "Adjunto"}
                  </Button>
                )}
              </article>
            ))}
          </div>
        )}
        {conversation && <Pager page={page} count={messages.data?.count ?? 0} onChange={setPage} />}
      </div>
      <Dialog
        open={editing !== false}
        onOpenChange={(v) => {
          if (!v && !busy) setEditing(false);
        }}
      >
        <DialogContent className="dialog-scroll w-[calc(100%-24px)]">
          <DialogTitle>{editing ? "Editar" : "Registrar"} mensaje</DialogTitle>
          <DialogDescription>
            Registro manual · {channelNames[channel]} · No envía mensajes al contacto.
          </DialogDescription>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="field-label">
                Dirección
                <select
                  className="field mt-2"
                  name="direction"
                  defaultValue={current?.direction ?? "sent"}
                >
                  <option value="sent">Enviado</option>
                  <option value="received">Recibido</option>
                </select>
              </label>
              <label className="field-label">
                Fecha y hora
                <input
                  name="occurred_at"
                  type="datetime-local"
                  className="field mt-2"
                  required
                  defaultValue={toLocal(current?.occurred_at)}
                />
              </label>
            </div>
            <label className="field-label">
              Contacto
              <select
                className="field mt-2"
                name="contact_id"
                defaultValue={current?.contact_id ?? ""}
              >
                <option value="">Contacto principal</option>
                {contacts.data?.rows.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Mensaje
              <textarea
                className="field mt-2"
                name="content"
                required
                defaultValue={current?.content ?? ""}
              />
            </label>
            <label className="field-label">
              Adjunto
              <input
                type="file"
                name="attachment"
                className="field mt-2 h-auto"
                accept="image/*,.pdf,.txt,.csv,.xlsx"
              />
            </label>
            {current?.attachment_name && (
              <p className="text-xs text-muted-foreground">Actual: {current.attachment_name}</p>
            )}
            <Button disabled={busy} className="w-full">
              {busy ? <LoaderCircle className="animate-spin" /> : <Plus />}Guardar registro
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
          <DialogTitle>¿Eliminar mensaje?</DialogTitle>
          <DialogDescription>
            El mensaje y su adjunto se eliminarán; su modificación quedará registrada.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busy} onClick={deleteMessage}>
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
