import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/crm/auth";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead("Iniciar sesión", "Acceso seguro para las dos cuentas autorizadas de 300 ARGENTINA."),
  component: AuthScreen,
});
