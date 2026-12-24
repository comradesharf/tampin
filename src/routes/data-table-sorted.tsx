import { useQuery } from "@connectrpc/connect-query";
import { Trans, useLingui } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  DataTable,
  createAppColumnHelper,
  useAppTable,
} from "@/components/tampin/ui/data-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  type SortFieldMap,
  orderByToSortingState,
  readOrder,
  sortingStateToOrderBy,
} from "@/lib/table-sorting";
import { Role, type RoleInfo } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";

const sortFields = {
  name: "name",
  role: "role",
  userCount: "user_count",
} as const satisfies SortFieldMap;

export const Route = createFileRoute("/data-table-sorted")({
  validateSearch: (search: Record<string, unknown>) => ({
    order_by: readOrder(search.order_by, sortFields),
  }),
  component: RouteComponent,
});

const columnHelper = createAppColumnHelper<RoleInfo>();

function RouteComponent() {
  const { t } = useLingui();
  const { order_by } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [simulateEmpty, setSimulateEmpty] = useState(false);
  const [simulateError, setSimulateError] = useState(false);

  const sorting = useMemo(
    () => orderByToSortingState(order_by, sortFields),
    [order_by],
  );

  const query = useQuery(UserService.method.listRoles, {
    orderBy: order_by ?? "",
  });

  const rows = useMemo(() => {
    if (simulateEmpty) {
      return [];
    }
    return query.data?.roles ?? [];
  }, [query.data, simulateEmpty]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Name</Trans>} />
          ),
          cell: (info) => info.getValue(),
        }),
        columnHelper.accessor("role", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Role</Trans>} />
          ),
          cell: (info) =>
            info.getValue() === Role.ADMIN ? "ROLE_ADMIN" : "ROLE_USER",
        }),
        columnHelper.accessor("description", {
          enableSorting: false,
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Description</Trans>} />
          ),
          cell: (info) => info.getValue(),
        }),
        columnHelper.accessor("userCount", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Users</Trans>} />
          ),
          cell: (info) => info.getValue(),
        }),
      ]),
    [],
  );

  const table = useAppTable({
    data: rows,
    columns,
    getRowId: (row) => String(row.role),
    state: {
      sorting,
    },
    onSortingChange: (updater) => {
      const nextOrderBy = sortingStateToOrderBy(updater, sorting, sortFields);
      void navigate({
        search: (prev) => ({ ...prev, order_by: nextOrderBy }),
        replace: true,
      });
    },
  });

  const errorMessage = simulateError
    ? t`Failed to load roles.`
    : query.isError
      ? query.error?.message || t`Failed to load roles.`
      : null;

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2 py-6">
      <Card className="w-full max-w-4xl">
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <Trans>Roles</Trans>
            </CardTitle>
            <CardDescription>
              <Trans>
                Sortable, unpaginated list of roles powered by DataTable,
                AIP-132 order_by, and Connect Query.
              </Trans>
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                id="simulate-empty"
                checked={simulateEmpty}
                onCheckedChange={setSimulateEmpty}
              />
              <Label htmlFor="simulate-empty">
                <Trans>Simulate empty</Trans>
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="simulate-error"
                checked={simulateError}
                onCheckedChange={setSimulateError}
              />
              <Label htmlFor="simulate-error">
                <Trans>Simulate error</Trans>
              </Label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}
          <table.AppTable>
            <DataTable table={table} />
          </table.AppTable>
        </CardContent>
      </Card>
    </div>
  );
}
