import { createFileRoute } from "@tanstack/react-router";
import { Events } from "@/components/crm/events";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => pageHead("Calendario", "Reuniones y agenda comercial de 300 ARGENTINA."),
  component: Page,
});
function Page() {
  return <Events table="meetings" />;
}
