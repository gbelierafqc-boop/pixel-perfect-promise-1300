import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getAccess } from "@/lib/crm/crm.functions";
import { useSession } from "./session";
import type { ReactNode, FormEvent } from "react";
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="login-shell">
      <aside className="login-aside">
        <img src="/images/300-wordmark.svg" alt="300 ARGENTINA" className="w-44" />
        <div className="login-bottom">
          <div className="h-px bg-sidebar-border mb-6" />
          <p className="text-xs text-sidebar-muted">ASESORAMIENTO · DESARROLLO · EXPANSIÓN</p>
          <p className="text-sm mt-3">Gestión de franquicias</p>
          <p className="text-xs text-sidebar-muted mt-7 flex items-center gap-2">
            <ShieldCheck size={14} />
            Espacio de trabajo privado
          </p>
        </div>
      </aside>
      <div className="login-workspace">
        <header className="h-16 border-b px-7 flex items-center justify-between text-xs text-muted-foreground">
          <span>CRM 300 ARGENTINA</span>
          <span className="flex items-center gap-2">
            <LockKeyhole size={13} />
            Acceso seguro
          </span>
        </header>
        <div className="login-form">{children}</div>
        <footer className="px-7 pb-6 text-xs text-muted-foreground flex justify-between">
          <span>300 ARGENTINA</span>
          <span>Información confidencial</span>
        </footer>
      </div>
    </div>
  );
}
export function AuthScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const access = useServerFn(getAccess);
  const { user, ready } = useSession();
  useEffect(() => {
    if (!user || !ready) return;
    let live = true;
    access()
      .then(() => {
        if (live) navigate({ to: "/dashboard", replace: true });
      })
      .catch(() => {
        if (live)
          setError("Esta cuenta no está autorizada. Usá uno de los dos accesos habilitados.");
      });
    return () => {
      live = false;
    };
  }, [user, ready]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (forgot) {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) throw err;
        setSent(true);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw new Error("Correo o contraseña incorrectos.");
        try {
          await access();
        } catch {
          await supabase.auth.signOut();
          throw new Error("Esta cuenta no está autorizada para acceder al CRM.");
        }
        await navigate({ to: "/dashboard", replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo continuar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame>
      <div className="auth-emblem">{forgot ? <Mail size={25} /> : <LockKeyhole size={25} />}</div>
      <p className="eyebrow mb-3">{forgot ? "RECUPERACIÓN DE ACCESO" : "TU ESPACIO DE TRABAJO"}</p>
      <h1>{forgot ? "Recuperar contraseña" : "Ingresá a tu CRM"}</h1>
      <p className="text-sm text-muted-foreground mt-3 mb-8">
        {forgot ? "Recibí un enlace seguro en tu correo." : "Bienvenida a CRM 300 ARGENTINA."}
      </p>
      {sent ? (
        <div className="border border-border rounded-md p-5">
          <ShieldCheck className="text-success mb-3" />
          <p className="font-semibold">Revisá tu correo</p>
          <p className="text-sm text-muted-foreground mt-2">
            Si existe una cuenta con ese correo, recibirás el enlace para definir una nueva
            contraseña.
          </p>
          <Button
            variant="link"
            className="px-0 mt-3"
            onClick={() => {
              setForgot(false);
              setSent(false);
            }}
          >
            Volver al acceso
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="field-label" htmlFor="email">
              Correo electrónico
            </label>
            <input
              className="field"
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nombre@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          {!forgot && (
            <div>
              <div className="flex items-center justify-between">
                <label className="field-label" htmlFor="password">
                  Contraseña
                </label>
                <Button
                  variant="link"
                  size="sm"
                  className="text-xs p-0 h-auto mb-1"
                  type="button"
                  onClick={() => {
                    setForgot(true);
                    setError("");
                  }}
                >
                  ¿Olvidaste tu contraseña?
                </Button>
              </div>
              <div className="relative">
                <input
                  className="field pr-11"
                  id="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-0.5 right-1"
                  aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive bg-accent p-3 rounded-md">
              {error}
            </p>
          )}
          <Button className="w-full h-11 mt-2" disabled={busy}>
            {busy ? (
              <LoaderCircle className="animate-spin" />
            ) : forgot ? (
              "Enviar enlace"
            ) : (
              "Ingresar al CRM"
            )}
            {!busy && <ArrowRight />}
          </Button>
          {forgot && (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setForgot(false);
                setError("");
              }}
            >
              Volver al acceso
            </Button>
          )}
        </form>
      )}
      <div className="mt-9 pt-6 border-t flex gap-3">
        <ShieldCheck size={18} className="text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Acceso exclusivo para las dos cuentas autorizadas de 300 ARGENTINA. Tu información
          permanece privada.
        </p>
      </div>
    </AuthFrame>
  );
}
export function PasswordScreen() {
  const { user, recovery, ready } = useSession();
  const [password, setPassword] = useState("");
  const [current, setCurrent] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const navigate = useNavigate();
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.updateUser(
      recovery ? { password } : { password, current_password: current },
    );
    setBusy(false);
    if (err) {
      setError("No se pudo cambiar la contraseña. Revisá el enlace o la contraseña actual.");
      return;
    }
    setDone(true);
  }
  return (
    <AuthFrame>
      <div className="auth-emblem">
        <LockKeyhole size={25} />
      </div>
      <h1>Definí tu contraseña</h1>
      <p className="text-sm text-muted-foreground my-4">
        Usá una contraseña personal de al menos 12 caracteres.
      </p>
      {!ready ? (
        <p>Validando enlace…</p>
      ) : done ? (
        <>
          <p className="text-success font-semibold">Contraseña actualizada.</p>
          <Button className="mt-5" onClick={() => navigate({ to: "/dashboard" })}>
            Abrir mi CRM
            <ArrowRight />
          </Button>
        </>
      ) : !user ? (
        <>
          <p role="alert" className="text-destructive text-sm">
            El enlace no es válido o venció.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => navigate({ to: "/auth" })}>
            Volver al acceso
          </Button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {!recovery && (
            <div>
              <label className="field-label" htmlFor="current">
                Contraseña actual
              </label>
              <input
                className="field"
                id="current"
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
          )}
          <div>
            <label className="field-label" htmlFor="new-password">
              Nueva contraseña
            </label>
            <input
              className="field"
              id="new-password"
              type="password"
              minLength={12}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="confirmation">
              Repetir contraseña
            </label>
            <input
              className="field"
              id="confirmation"
              type="password"
              minLength={12}
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
          <Button disabled={busy} className="w-full">
            Guardar contraseña
            <ArrowRight />
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}
