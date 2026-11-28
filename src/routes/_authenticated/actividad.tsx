import { createFileRoute } from "@tanstack/react-router";
import { Activity } from "@/components/crm/activity";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/actividad")({
  head: () => pageHead("Historial de actividad", "Autoría y trazabilidad de cambios del CRM."),
  component: Page,
});
function Page() {
  return <Activity />;
}
