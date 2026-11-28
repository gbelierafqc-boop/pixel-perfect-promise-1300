import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tables, canUseCrm, type RecordData } from "./model";

export const getAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error } = await context.supabase.rpc("is_crm_user");
    if (error || !allowed)
      throw new Error("Esta cuenta no está autorizada para CRM 300 ARGENTINA.");
    const [{ data: profile }, { data: role }, { data: authorization }] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).single(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single(),
      context.supabase
        .from("authorized_users")
        .select("slot")
        .eq("user_id", context.userId)
        .single(),
    ]);
    if (!canUseCrm(authorization?.slot, role?.role)) throw new Error("Acceso no autorizado");
    return { userId: context.userId, profile, role: role?.role ?? "guest" };
  });
export const listRecords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      table: z.enum(tables),
      page: z.number().int().min(0).default(0),
      search: z.string().max(150).default(""),
      status: z.string().default(""),
      sector: z.string().default(""),
      province: z.string().default(""),
      minBranches: z.number().min(0).optional(),
      contactFrom: z.string().optional(),
      contactTo: z.string().optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
      rootNotes: z.boolean().optional(),
      reminderDue: z.boolean().optional(),
      entityKey: z
        .enum(["brand_id", "investor_id", "conversation_id", "record_id", "parent_id"])
        .optional(),
      entityId: z.string().uuid().optional(),
      sales: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("is_crm_user");
    if (!allowed) throw new Error("Acceso no autorizado");
    let query = (context.supabase as SupabaseClient)
      .from(data.table)
      .select("*", { count: "exact" });
    const order =
      data.table === "tasks"
        ? "due_at"
        : data.table === "meetings"
          ? "starts_at"
          : data.table === "messages"
            ? "occurred_at"
            : data.table === "audit_logs"
              ? "occurred_at"
              : data.table === "stages"
                ? "position"
                : data.table === "profiles"
                  ? "display_name"
                  : data.table === "authorized_users"
                    ? "slot"
                    : data.table === "user_roles"
                      ? "role"
                      : "created_at";
    query = query.order(order, {
      ascending: ["stages", "profiles", "tasks", "meetings"].includes(data.table),
    });
    if (data.entityKey && data.entityId) query = query.eq(data.entityKey, data.entityId);
    if (
      data.search &&
      ["brands", "investors", "contacts", "tasks", "meetings"].includes(data.table)
    )
      query = query.ilike(
        data.table === "tasks" || data.table === "meetings" ? "title" : "name",
        `%${data.search.replace(/[%_]/g, "")}%`,
      );
    if (data.status) query = query.eq("status", data.status);
    if (data.sector && data.table === "brands")
      query = query.ilike("sector", `%${data.sector.replace(/[%_]/g, "")}%`);
    if (data.province) query = query.ilike("province", `%${data.province.replace(/[%_]/g, "")}%`);
    if (data.minBranches !== undefined && data.table === "brands")
      query = query.gte("own_branches", data.minBranches);
    if (data.contactFrom && data.table === "brands")
      query = query.gte("first_contact", data.contactFrom);
    if (data.contactTo && data.table === "brands")
      query = query.lte("first_contact", data.contactTo);
    if (data.sales) query = query.eq("in_sales", true);
    if (data.rootNotes && data.table === "notes") query = query.is("parent_id", null);
    if (data.dateFrom && ["tasks", "meetings"].includes(data.table))
      query = query.gte(data.table === "tasks" ? "due_at" : "starts_at", data.dateFrom);
    if (data.dateTo && ["tasks", "meetings"].includes(data.table))
      query = query.lt(data.table === "tasks" ? "due_at" : "starts_at", data.dateTo);
    if (data.reminderDue && data.table === "tasks") {
      const now = new Date().toISOString();
      query = query
        .neq("status", "Completada")
        .or(`remind_at.lte.${now},and(remind_at.is.null,due_at.lte.${now})`);
    }
    const { data: rows, error, count } = await query.range(data.page * 50, data.page * 50 + 49);
    if (error) throw new Error("No se pudo consultar la información.");
    return { rows: (rows ?? []) as unknown as RecordData[], count: count ?? 0 };
  });
export const getRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ table: z.enum(["brands", "investors"]), id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("is_crm_user");
    if (!allowed) throw new Error("Acceso no autorizado");
    const { data: row, error } = await context.supabase
      .from(data.table)
      .select("*")
      .eq("id", data.id)
      .single();
    if (error || !row) throw new Error("La ficha no existe o fue eliminada.");
    return row as unknown as RecordData;
  });
export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      table: z.enum([
        "brands",
        "investors",
        "contacts",
        "conversations",
        "messages",
        "notes",
        "tasks",
        "meetings",
        "brand_investors",
        "stages",
      ]),
      id: z.string().uuid().nullable().default(null),
      payload: z.record(z.string(), z.json()),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("crm_write", {
      p_table: data.table,
      p_id: data.id as unknown as string,
      p_data: data.payload as Json,
    });
    if (error)
      throw new Error(
        error.message.includes("etapa") ||
          error.message.includes("contacto") ||
          error.message.includes("comentario")
          ? error.message
          : "No se pudo guardar. Revisá los datos y tu acceso.",
      );
    return { id };
  });
export const deleteRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      table: z.enum([
        "brands",
        "investors",
        "contacts",
        "conversations",
        "messages",
        "notes",
        "tasks",
        "meetings",
        "brand_investors",
        "stages",
      ]),
      id: z.string().uuid(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("is_crm_user");
    if (!allowed) throw new Error("Acceso no autorizado");
    const { data: rows, error } = await context.supabase
      .from(data.table)
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length)
      throw new Error("No se pudo eliminar. Una etapa en uso no puede eliminarse.");
    return { deleted: true };
  });
export const getDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed } = await context.supabase.rpc("is_crm_user");
    if (!allowed) throw new Error("Acceso no autorizado");
    const [{ data: metrics, error }, { data: tasks }, { data: meetings }, { data: activity }] =
      await Promise.all([
        context.supabase.rpc("crm_metrics"),
        context.supabase
          .from("tasks")
          .select("*")
          .neq("status", "Completada")
          .order("due_at")
          .limit(6),
        context.supabase
          .from("meetings")
          .select("*")
          .eq("status", "Pendiente")
          .gte("starts_at", new Date().toISOString())
          .order("starts_at")
          .limit(5),
        context.supabase
          .from("audit_logs")
          .select("*")
          .order("occurred_at", { ascending: false })
          .limit(5),
      ]);
    if (error) throw new Error("No se pudo cargar el panel.");
    return {
      metrics: metrics as unknown as Record<string, number | { name: string; total: number }[]>,
      tasks: (tasks ?? []) as unknown as RecordData[],
      meetings: (meetings ?? []) as unknown as RecordData[],
      activity: (activity ?? []) as unknown as RecordData[],
    };
  });
export const importRecords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      table: z.enum(["brands", "investors"]),
      rows: z.array(z.record(z.string(), z.json())).max(2000),
      mode: z.enum(["skip", "update"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("crm_import", {
      p_table: data.table,
      p_rows: data.rows as Json,
      p_mode: data.mode,
    });
    if (error)
      throw new Error("La importación no se guardó. Revisá las filas y los campos obligatorios.");
    return result as unknown as { inserted: number; updated: number; skipped: number };
  });
export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ displayName: z.string().trim().min(1).max(100) }))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("is_crm_user");
    if (!allowed) throw new Error("Acceso no autorizado");
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName })
      .eq("id", context.userId);
    if (error) throw new Error("No se pudo guardar el perfil");
    return { saved: true };
  });
