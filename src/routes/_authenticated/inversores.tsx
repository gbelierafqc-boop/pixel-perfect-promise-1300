import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/components/crm/records";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/inversores")({
  head: () =>
    pageHead("Inversores", "Gestión de interesados, capital y oportunidades de inversión."),
  component: Page,
});
function Page() {
  return <Records kind="investors" />;
}
