import { createFileRoute } from "@tanstack/react-router";
import { PasswordScreen } from "@/components/crm/auth";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(
      "Definir contraseña",
      "Establecé tu contraseña personal de acceso a CRM 300 ARGENTINA.",
    ),
  component: PasswordScreen,
});
