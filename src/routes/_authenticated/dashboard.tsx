import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/crm/dashboard";
import { dashboardOptions } from "@/lib/crm/queries";
import { pageHead } from "@/lib/crm/model";
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead(
      "Panel principal",
      "Indicadores de marcas, inversores, tareas y reuniones de 300 ARGENTINA.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardOptions()),
  component: Dashboard,
});
