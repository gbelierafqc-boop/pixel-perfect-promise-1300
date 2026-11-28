import { queryOptions } from "@tanstack/react-query";
import { getAccess, getDashboard, listRecords, getRecord } from "./crm.functions";
export const accessOptions = () =>
  queryOptions({ queryKey: ["crm", "access"], queryFn: () => getAccess(), staleTime: 60000 });
export const dashboardOptions = () =>
  queryOptions({ queryKey: ["crm", "dashboard"], queryFn: () => getDashboard() });
export const listOptions = (data: Parameters<typeof listRecords>[0]["data"]) =>
  queryOptions({ queryKey: ["crm", "list", data], queryFn: () => listRecords({ data }) });
export const recordOptions = (table: "brands" | "investors", id: string) =>
  queryOptions({
    queryKey: ["crm", "record", table, id],
    queryFn: () => getRecord({ data: { table, id } }),
  });
