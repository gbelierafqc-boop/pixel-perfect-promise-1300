import { useState, useEffect } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Building2,
  UsersRound,
  ListTodo,
  CalendarDays,
  History,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Search,
  LogOut,
  ChevronRight,
  X,
  ShieldCheck,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { accessOptions, listOptions } from "@/lib/crm/queries";
import { toast } from "sonner";
const nav = [
  { path: "/dashboard", name: "Panel principal", icon: LayoutDashboard },
  { path: "/marcas", name: "Formato · Marcas", icon: Building2 },
  { path: "/inversores", name: "Ventas · Inversores", icon: UsersRound },
  { path: "/tareas", name: "Tareas y seguimientos", icon: ListTodo },
  { path: "/calendario", name: "Calendario", icon: CalendarDays },
  { path: "/actividad", name: "Historial de actividad", icon: History },
  { path: "/configuracion", name: "Configuración", icon: Settings2 },
] as const;
export function CrmShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [notifications, setNotifications] = useState(false);
  const { data: access } = useSuspenseQuery(accessOptions());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    setMobile(false);
    setSearch("");
    setNotifications(false);
  }, [path]);
  const brands = useQuery({
    ...listOptions({
      table: "brands",
      search: term,
      page: 0,
      status: "",
      sector: "",
      province: "",
    }),
    enabled: term.length >= 2,
  });
  const people = useQuery({
    ...listOptions({
      table: "investors",
      search: term,
      page: 0,
      status: "",
      sector: "",
      province: "",
    }),
    enabled: term.length >= 2,
  });
  const reminders = useQuery({
    ...listOptions({
      table: "tasks",
      page: 0,
      search: "",
      status: "",
      sector: "",
      province: "",
      reminderDue: true,
    }),
    enabled: notifications,
  });
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("No se pudo cerrar la sesión");
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <>
      <aside
        className={`crm-sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}
      >
        <div className="px-6 pt-8 pb-8 border-b border-sidebar-border mx-3">
          {collapsed ? (
            <span className="text-2xl font-black">
              300<span className="text-primary">.</span>
            </span>
          ) : (
            <img src="/images/300-wordmark.svg" alt="300 ARGENTINA" className="w-40 h-auto" />
          )}
        </div>
        <div className="p-4 flex-1">
          <p className="text-sidebar-muted text-[10px] font-semibold mb-3 px-3">
            {collapsed ? "CRM" : "ESPACIO DE TRABAJO"}
          </p>
          <nav className="space-y-1">
            {nav.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="crm-nav"
                data-active={path.startsWith(item.path)}
                title={item.name}
              >
                <item.icon size={19} className="shrink-0" />
                {!collapsed && <span>{item.name}</span>}
              </Link>
            ))}
          </nav>
        </div>
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-3 mb-3">
            <div className="size-9 rounded-md bg-sidebar-accent grid place-items-center text-sm font-semibold">
              {access.profile?.display_name.slice(0, 2).toUpperCase() || "US"}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm truncate font-semibold">
                  {access.profile?.display_name || "Mi cuenta"}
                </p>
                <p className="text-xs text-sidebar-muted">
                  {access.role === "admin" ? "Administradora" : "Invitado"} · Acceso completo
                </p>
              </div>
            )}
          </div>
          <Button
            variant="nav"
            className="w-full justify-start"
            onClick={signOut}
            title="Cerrar sesión"
          >
            <LogOut />
            {!collapsed && "Cerrar sesión"}
          </Button>
        </div>
      </aside>
      {mobile && (
        <Button
          variant="overlay"
          className="fixed inset-0 z-30 h-full w-full rounded-none"
          aria-label="Cerrar menú"
          onClick={() => setMobile(false)}
        />
      )}
      <div className={`crm-main ${collapsed ? "collapsed" : ""}`}>
        <header className="crm-header">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
              title="Menú"
              className="hidden md:inline-flex"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Abrir menú"
              className="md:hidden"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </Button>
            <div className="relative max-w-lg flex-1">
              <Search size={17} className="absolute left-0 top-2 text-muted-foreground" />
              <input
                aria-label="Buscar marcas y personas"
                placeholder="Buscar marcas y personas…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent py-1.5 pl-7 outline-none text-sm min-w-0"
              />
              {term.length >= 2 && (
                <div className="absolute top-11 left-0 right-0 panel z-50 p-3 max-h-80 overflow-y-auto">
                  {[...(brands.data?.rows ?? []), ...(people.data?.rows ?? [])].length === 0 ? (
                    <p className="p-2 text-sm text-muted-foreground">Sin resultados</p>
                  ) : (
                    <>
                      {brands.data?.rows.map((r) => (
                        <Link
                          to="/marcas/$id"
                          params={{ id: r.id }}
                          key={r.id}
                          className="flex items-center gap-2 p-2 hover:bg-secondary rounded-md"
                        >
                          <Building2 size={16} />
                          {r.name}
                        </Link>
                      ))}
                      {people.data?.rows.map((r) => (
                        <Link
                          to="/inversores/$id"
                          params={{ id: r.id }}
                          key={r.id}
                          className="flex items-center gap-2 p-2 hover:bg-secondary rounded-md"
                        >
                          <UsersRound size={16} />
                          {r.name}
                        </Link>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden lg:flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck size={14} className="text-success" />
              Espacio privado
            </span>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Recordatorios"
                title="Recordatorios"
                onClick={() => setNotifications(!notifications)}
              >
                <Bell />
              </Button>
              {notifications && (
                <div className="absolute top-12 right-0 panel z-50 w-72 p-4">
                  <h3 className="font-semibold mb-3">Recordatorios</h3>
                  {reminders.data?.rows
                    .filter(
                      (t) =>
                        t.status !== "Completada" &&
                        new Date(t.remind_at || t.due_at || "").getTime() <= Date.now(),
                    )
                    .map((t) => (
                      <Link to="/tareas" key={t.id} className="block text-sm py-2 border-t">
                        {t.title}
                      </Link>
                    ))}
                  {!reminders.data?.rows.some(
                    (t) =>
                      t.status !== "Completada" &&
                      new Date(t.remind_at || t.due_at || "").getTime() <= Date.now(),
                  ) && (
                    <p className="text-sm text-muted-foreground">
                      No hay recordatorios pendientes.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="hidden sm:flex items-center text-xs border-l pl-4 gap-2 text-muted-foreground">
              300 ARGENTINA
              <ChevronRight size={12} />
              <span className="text-foreground">CRM</span>
            </div>
          </div>
        </header>
        <main className="crm-content">
          <Outlet />
        </main>
        <footer className="border-t px-6 py-4 flex justify-between text-[11px] text-muted-foreground">
          <span>300 ARGENTINA · Gestión de franquicias</span>
          <span>CRM privado</span>
        </footer>
      </div>
    </>
  );
}
