import { createFileRoute } from "@tanstack/react-router";
import { Events } from "@/components/crm/events";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/tareas")({
  head: () =>
    pageHead("Tareas y seguimientos", "Organización de tareas, vencimientos y responsables."),
  component: Page,
});
function Page() {
  return <Events table="tasks" />;
}
