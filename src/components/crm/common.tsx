import { Building2, ChevronLeft, ChevronRight, Plus, LoaderCircle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
export function Empty({
  title = "Todavía no hay registros",
  action,
  children,
}: {
  title?: string;
  action?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={23} />
      </div>
      <h3 className="font-semibold">{title}</h3>
      {children && <p className="text-sm text-muted-foreground max-w-xs">{children}</p>}
      {action && (
        <Button variant="outline" size="sm" className="mt-3" onClick={action}>
          <Plus />
          Crear registro
        </Button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="empty">
      <LoaderCircle className="animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Cargando información…</p>
    </div>
  );
}
export function Status({ value }: { value: string | undefined }) {
  const tone =
    value === "Cerrado" || value === "Realizada" || value === "Completada" || value === "Interesada"
      ? "success"
      : value === "Pendiente" || value === "Reunión pendiente" || value === "En curso"
        ? "warning"
        : value === "En desarrollo" || value === "Negociación"
          ? "primary"
          : "";
  return (
    <span className="badge" data-tone={tone}>
      <span className="size-1.5 rounded-full bg-current" />
      {value ?? "Sin estado"}
    </span>
  );
}
export function PageTitle({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="page-heading">{title}</h1>
        <p className="text-muted-foreground text-sm mt-2">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}
export function Pager({
  page,
  count,
  onChange,
}: {
  page: number;
  count: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between p-4 border-t text-sm text-muted-foreground">
      <span>
        {count === 0
          ? "0 registros"
          : `${page * 50 + 1}–${Math.min((page + 1) * 50, count)} de ${count}`}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={page === 0}
          title="Página anterior"
          aria-label="Página anterior"
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <span className="px-2">{page + 1}</span>
        <Button
          variant="ghost"
          size="icon"
          disabled={(page + 1) * 50 >= count}
          title="Página siguiente"
          aria-label="Página siguiente"
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
export function EntityMark({ name }: { name: string | undefined }) {
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary font-semibold text-muted-foreground">
      {name?.slice(0, 2).toUpperCase() || <Building2 size={17} />}
    </span>
  );
}
