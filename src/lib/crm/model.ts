export const brandStages = [
  "Nueva candidata",
  "Pendiente de investigar",
  "Contactada",
  "Sin respuesta",
  "Respondió",
  "Interesada",
  "Reunión pendiente",
  "Reunión realizada",
  "En desarrollo",
  "Modelo de franquicia terminado",
  "Derivada al área de Ventas",
  "Descartada",
];
export const investorStages = [
  "Nuevo interesado",
  "Contactado",
  "Respondió",
  "Calificado",
  "Reunión pendiente",
  "Reunión realizada",
  "Propuesta enviada",
  "Negociación",
  "Cerrado",
  "No interesado",
];
export const tables = [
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
  "audit_logs",
  "profiles",
  "authorized_users",
  "user_roles",
] as const;
export type Table = (typeof tables)[number];
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type Details = Record<string, string | number | boolean | null>;
export type RecordData = {
  id: string;
  name?: string;
  title?: string;
  sector?: string;
  province?: string;
  city?: string;
  status?: string;
  capital?: number;
  own_branches?: number;
  franchises?: number;
  first_contact?: string | null;
  in_sales?: boolean;
  details?: Details;
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
  updated_by?: string | null;
  brand_id?: string | null;
  investor_id?: string | null;
  parent_id?: string | null;
  content?: string;
  channel?: string;
  direction?: string;
  conversation_id?: string;
  contact_id?: string | null;
  occurred_at?: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  due_at?: string;
  remind_at?: string | null;
  starts_at?: string;
  description?: string;
  priority?: string;
  assignee_id?: string | null;
  advisor_id?: string | null;
  location?: string;
  position?: string | number;
  email?: string;
  phone?: string;
  display_name?: string;
  avatar_url?: string;
  preferences?: Details;
  slot?: number;
  user_id?: string;
  role?: string;
  kind?: string;
  table_name?: string;
  record_id?: string;
  action?: string;
  actor_id?: string | null;
  before_data?: { [key: string]: JsonValue } | null;
  after_data?: { [key: string]: JsonValue } | null;
};
export type Field = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "email" | "url" | "textarea";
  required?: boolean;
  main?: boolean;
};
export const brandFields: Field[] = [
  { key: "name", label: "Nombre de la marca", required: true, main: true },
  { key: "sector", label: "Rubro", main: true },
  { key: "subsector", label: "Subrubro" },
  { key: "description", label: "Descripción de la actividad", type: "textarea" },
  { key: "start_year", label: "Año de inicio", type: "number" },
  { key: "trajectory", label: "Trayectoria", type: "textarea" },
  { key: "own_branches", label: "Sucursales propias", type: "number", main: true },
  { key: "franchises", label: "Franquicias", type: "number", main: true },
  { key: "locations", label: "Localización de sucursales", type: "textarea" },
  { key: "province", label: "Provincia", main: true },
  { key: "premises", label: "Tipo de local" },
  { key: "website", label: "Página web", type: "url" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "tiktok", label: "TikTok" },
  { key: "phone", label: "Teléfono" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Correo electrónico", type: "email" },
  { key: "owner", label: "Titular o responsable" },
  { key: "contact_position", label: "Cargo del contacto" },
  { key: "first_contact", label: "Fecha del primer contacto", type: "date", main: true },
  { key: "contact_channel", label: "Medio de contacto" },
  { key: "contact_result", label: "Resultado del contacto", type: "textarea" },
  { key: "meeting_date", label: "Fecha de reunión", type: "date" },
  { key: "observations", label: "Observaciones", type: "textarea" },
];
export const investorFields: Field[] = [
  { key: "name", label: "Nombre y apellido", required: true, main: true },
  { key: "phone", label: "Teléfono" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Correo electrónico", type: "email" },
  { key: "city", label: "Ciudad", main: true },
  { key: "province", label: "Provincia", main: true },
  { key: "activity", label: "Actividad laboral o empresarial" },
  { key: "capital", label: "Capital disponible (ARS)", type: "number", main: true },
  { key: "investment_range", label: "Rango de inversión" },
  { key: "interests", label: "Rubros de interés" },
  { key: "franchise_interests", label: "Franquicias de interés" },
  { key: "source", label: "Origen del contacto" },
  { key: "entry_date", label: "Fecha de ingreso", type: "date" },
  { key: "observations", label: "Observaciones", type: "textarea" },
];
export const channelNames: Record<string, string> = {
  email: "Correo electrónico",
  instagram: "Instagram",
  whatsapp: "WhatsApp Business",
};
export function canUseCrm(slot: number | undefined, role: string | undefined) {
  return (slot === 1 || slot === 2) && (role === "admin" || role === "guest");
}
export function entityRelation(kind: "brands" | "investors", id: string) {
  return kind === "brands"
    ? { brand_id: id, investor_id: null }
    : { investor_id: id, brand_id: null };
}
export function belongsTo(record: RecordData, kind: "brands" | "investors", id: string) {
  return kind === "brands" ? record.brand_id === id : record.investor_id === id;
}
export function safeCell(value: unknown) {
  const s = String(value ?? "");
  return /^[\s]*[=+@\-\t\r]/.test(s) ? `'${s}` : s;
}
export function fieldValue(record: RecordData, key: string): string {
  const main = record[key as keyof RecordData];
  return String(main ?? record.details?.[key] ?? "");
}
export function dateLabel(value: string | undefined | null, time = false) {
  if (!value) return "Sin fecha";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : { year: "numeric" }),
  }).format(date);
}
export function money(value: number | undefined) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · CRM 300 ARGENTINA` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · CRM 300 ARGENTINA` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}
