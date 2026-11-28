import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/crm/auth";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Acceso privado",
      "Ingresá al CRM privado de 300 ARGENTINA para gestionar marcas, franquicias e inversores.",
    ),
  component: AuthScreen,
});
