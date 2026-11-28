import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/crm/settings";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/configuracion")({
  head: () => pageHead("Configuración", "Gestión de perfiles, etapas y respaldo privado del CRM."),
  component: Page,
});
function Page() {
  return <Settings />;
}
