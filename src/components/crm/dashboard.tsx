import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  Phone,
  HeartHandshake,
  BriefcaseBusiness,
  CalendarDays,
  Store,
  ArrowUpRight,
  Plus,
  ArrowRight,
  UsersRound,
  Handshake,
  CheckCircle2,
  ListTodo,
  Clock3,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardOptions } from "@/lib/crm/queries";
import { dateLabel } from "@/lib/crm/model";
import { PageTitle, Empty, Status } from "./common";
import { useState } from "react";
import { Editor } from "./editor";
export function Dashboard() {
  const { data } = useSuspenseQuery(dashboardOptions());
  const [create, setCreate] = useState<"brands" | "investors" | null>(null);
  const m = data.metrics;
  const value = (key: string) => Number(m[key] ?? 0);
  const stages = Array.isArray(m["brand_stages"]) ? m["brand_stages"] : [];
  const metrics = [
    {
      key: "brands",
      label: "Marcas registradas",
      icon: Building2,
      sub: "Base de Formato",
      to: "/marcas",
    },
    {
      key: "contacted",
      label: "Marcas contactadas",
      icon: Phone,
      sub: "Primer contacto realizado",
      to: "/marcas",
    },
    {
      key: "interested",
      label: "Marcas interesadas",
      icon: HeartHandshake,
      sub: "Oportunidades de desarrollo",
      to: "/marcas",
    },
    {
      key: "development",
      label: "En desarrollo",
      icon: BriefcaseBusiness,
      sub: "Modelo de franquicia en proceso",
      to: "/marcas",
    },
    {
      key: "ready",
      label: "Listas para comercializar",
      icon: Store,
      sub: "Disponibles para expansión",
      to: "/marcas",
    },
    {
      key: "pending_meetings",
      label: "Reuniones pendientes",
      icon: CalendarDays,
      sub: "Agenda de Formato y Ventas",
      to: "/calendario",
    },
  ] as const;
  return (
    <>
      <PageTitle
        eyebrow="VISTA GENERAL"
        title="Panel principal"
        description="Cada oportunidad, en un solo lugar."
        actions={
          <>
            <Button variant="outline" onClick={() => setCreate("investors")}>
              <UsersRound />
              Nuevo inversor
            </Button>
            <Button onClick={() => setCreate("brands")}>
              <Plus />
              Nueva marca
            </Button>
          </>
        }
      />
      <div className="flex items-center gap-2 mb-4">
        <span className="size-1.5 bg-primary rounded-full" />
        <h2 className="text-sm font-semibold">Área de Formato</h2>
        <span className="text-xs text-muted-foreground ml-auto">
          Marcas y desarrollo de franquicias
        </span>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 mb-7">
        {metrics.map((item) => (
          <Link
            to={item.to}
            key={item.key}
            className="panel metric hover:border-input transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-muted-foreground">{item.label}</span>
              <div className="metric-icon">
                <item.icon size={18} />
              </div>
            </div>
            <div className="flex items-end justify-between">
              <span className="metric-number">{value(item.key)}</span>
              <ArrowUpRight size={16} className="text-muted-foreground" />
            </div>
            <span className="text-xs text-muted-foreground mt-2">{item.sub}</span>
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-2 mb-4">
        <span className="size-1.5 bg-chart-2 rounded-full" />
        <h2 className="text-sm font-semibold">Área de Ventas</h2>
        <span className="text-xs text-muted-foreground ml-auto">Inversores y comercialización</span>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-5 border-y py-5 gap-5 mb-8 bg-card">
        {[
          { key: "investors", label: "Total de inversores", icon: UsersRound },
          { key: "active", label: "Inversores activos", icon: HeartHandshake },
          { key: "commercial_meetings", label: "Reuniones comerciales", icon: CalendarDays },
          { key: "negotiations", label: "Negociaciones abiertas", icon: Handshake },
          { key: "closed", label: "Cierres concretados", icon: CheckCircle2 },
        ].map((item) => (
          <Link to="/inversores" key={item.key} className="px-5 flex items-center gap-3">
            <item.icon size={19} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="text-2xl font-semibold tabular-nums">{value(item.key)}</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5 mb-5">
        <section className="panel">
          <div className="p-5 border-b flex justify-between items-center">
            <div>
              <h2 className="font-semibold">Oportunidades de Formato</h2>
              <p className="text-xs text-muted-foreground mt-1">Distribución de marcas por etapa</p>
            </div>
            <Link to="/marcas" className="text-muted-foreground" aria-label="Ver marcas">
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="p-5 space-y-4">
            {stages.slice(0, 8).map((s, i) => (
              <div
                key={s.name}
                className="grid grid-cols-[minmax(100px,1fr)_1fr_22px] gap-3 items-center"
              >
                <span className="text-xs text-muted-foreground">{s.name}</span>
                <progress
                  className={`crm-progress tone-${i % 3}`}
                  max={Math.max(value("brands"), 1)}
                  value={s.total}
                />
                <span className="text-xs font-semibold text-right">{s.total}</span>
              </div>
            ))}
            <div className="flex justify-between border-t pt-4 text-xs">
              <span className="text-muted-foreground">Total de marcas</span>
              <span className="font-semibold">{value("brands")}</span>
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="p-5 border-b flex justify-between items-center">
            <div>
              <h2 className="font-semibold">Próximas reuniones</h2>
              <p className="text-xs text-muted-foreground mt-1">Tu agenda de los próximos días</p>
            </div>
            <Link to="/calendario" className="text-muted-foreground" aria-label="Abrir calendario">
              <CalendarDays size={18} />
            </Link>
          </div>
          {data.meetings.length === 0 ? (
            <Empty title="Tu agenda está despejada">
              <span>No hay próximas reuniones.</span>
            </Empty>
          ) : (
            <div className="divide-y">
              {data.meetings.map((r) => (
                <Link to="/calendario" key={r.id} className="p-5 flex gap-3">
                  <div className="metric-icon">
                    <CalendarDays size={17} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{r.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {dateLabel(r.starts_at, true)}
                    </p>
                  </div>
                  <ArrowUpRight className="ml-auto text-muted-foreground" size={16} />
                </Link>
              ))}
            </div>
          )}
          <Link
            to="/calendario"
            className="border-t p-4 flex items-center justify-center gap-2 text-xs font-semibold text-primary"
          >
            Ver calendario
            <ArrowRight size={14} />
          </Link>
        </section>
      </div>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5">
        <section className="panel">
          <div className="p-5 border-b flex items-center justify-between">
            <h2 className="font-semibold">Tareas y seguimientos</h2>
            <Link to="/tareas" className="text-xs text-primary font-semibold">
              Ver todas
            </Link>
          </div>
          {data.tasks.length === 0 ? (
            <Empty title="Todo al día">
              <span>No hay tareas pendientes.</span>
            </Empty>
          ) : (
            <div className="divide-y">
              {data.tasks.map((r) => (
                <Link to="/tareas" key={r.id} className="p-4 flex gap-3 items-center">
                  <ListTodo className="text-muted-foreground" size={18} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{r.title}</p>
                    <p className="text-xs text-muted-foreground">{dateLabel(r.due_at, true)}</p>
                  </div>
                  <Status value={r.status} />
                </Link>
              ))}
            </div>
          )}
        </section>
        <section className="panel">
          <div className="p-5 border-b">
            <h2 className="font-semibold">Actividad reciente</h2>
          </div>
          {data.activity.length === 0 ? (
            <Empty title="El historial comienza acá">
              <span>No hay modificaciones registradas.</span>
            </Empty>
          ) : (
            <div className="divide-y">
              {data.activity.map((r) => (
                <Link to="/actividad" key={r.id} className="p-4 flex gap-3">
                  <History className="text-muted-foreground" size={17} />
                  <div>
                    <p className="text-sm">
                      {r.action === "INSERT"
                        ? "Nuevo registro"
                        : r.action === "UPDATE"
                          ? "Registro actualizado"
                          : "Registro eliminado"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dateLabel(r.occurred_at, true)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
      {create && <Editor table={create} open onClose={() => setCreate(null)} />}
    </>
  );
}
