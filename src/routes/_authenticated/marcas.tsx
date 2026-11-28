import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/components/crm/records";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/marcas")({
  head: () =>
    pageHead("Marcas", "Fichas de marcas, contactos y oportunidades de desarrollo de franquicias."),
  component: Page,
});
function Page() {
  return <Records kind="brands" />;
}
