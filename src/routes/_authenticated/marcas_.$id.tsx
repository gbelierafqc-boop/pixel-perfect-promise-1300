import { createFileRoute } from "@tanstack/react-router";
import { Detail } from "@/components/crm/detail";
import { recordOptions } from "@/lib/crm/queries";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/marcas_/$id")({
  head: () =>
    pageHead(
      "Ficha de marca",
      "Información, comunicaciones, notas y seguimientos privados de 300 ARGENTINA.",
    ),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(recordOptions("brands", params.id)),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <Detail kind="brands" id={id} />;
}
