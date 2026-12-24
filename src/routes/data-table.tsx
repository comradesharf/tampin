import { useInfiniteQuery } from "@connectrpc/connect-query";
import { Trans, useLingui } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  DataTable,
  createAppColumnHelper,
  useAppTable,
} from "@/components/tampin/ui/data-table";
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
import { Role, type User } from "@/proto/acme/user/v1/user_pb";
import { UserService } from "@/proto/acme/user/v1/user_service_pb";

const sortFields = {
  name: "first_name",
  email: "email",
  role: "role",
  isVerified: "is_verified",
  savingsAmount: "savings_amount",
} as const satisfies SortFieldMap;

export const Route = createFileRoute("/data-table")({
  validateSearch: (search: Record<string, unknown>) => ({
    order_by: readOrder(search.order_by, sortFields),
  }),
  component: RouteComponent,
});

const columnHelper = createAppColumnHelper<User>();

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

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

  const query = useInfiniteQuery(
    UserService.method.listUsers,
    { pageSize: 5, pageToken: "", filter: "", orderBy: order_by ?? "" },
    {
      pageParamKey: "pageToken",
      getNextPageParam: (lastPage) => lastPage.nextPageToken || undefined,
    },
  );

  const rows = useMemo(() => {
    if (simulateEmpty) {
      return [];
    }
    return query.data?.pages.flatMap((page) => page.users) ?? [];
  }, [query.data, simulateEmpty]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "name",
          enableSorting: true,
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Name</Trans>} />
          ),
          cell: ({ row }) =>
            `${row.original.firstName} ${row.original.lastName}`.trim(),
        }),
        columnHelper.accessor("email", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Email</Trans>} />
          ),
          cell: (info) => info.getValue(),
        }),
        columnHelper.accessor("role", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Role</Trans>} />
          ),
          cell: (info) =>
            info.getValue() === Role.ADMIN ? (
              <Trans>Admin</Trans>
            ) : (
              <Trans>User</Trans>
            ),
        }),
        columnHelper.accessor("isVerified", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Verified</Trans>} />
          ),
          cell: (info) =>
            info.getValue() ? <Trans>Yes</Trans> : <Trans>No</Trans>,
        }),
        columnHelper.accessor("savingsAmount", {
          header: ({ header }) => (
            <header.ColumnHeader title={<Trans>Savings</Trans>} />
          ),
          cell: (info) => currencyFormatter.format(info.getValue()),
        }),
      ]),
    [],
  );

  const table = useAppTable({
    data: rows,
    columns,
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
    meta: {
      query: {
        hasNextPage: simulateEmpty ? false : query.hasNextPage,
        isFetching: query.isFetching,
        isFetchNextPageError: simulateError || query.isFetchNextPageError,
        fetchNextPage: query.fetchNextPage,
        error: simulateError
          ? new Error(t`Failed to load the next page of users.`)
          : query.error,
      },
    },
  });

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-white bg-[repeating-conic-gradient(#e5e7eb_0%_25%,transparent_0%_50%)] bg-size-[20px_20px] px-2 py-6">
      <Card className="w-full max-w-4xl">
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <Trans>Users</Trans>
            </CardTitle>
            <CardDescription>
              <Trans>
                Paginated, sortable list of users powered by DataTable, AIP-132
                order_by, and Connect Query.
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
                <Trans>Simulate next-page error</Trans>
              </Label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <table.AppTable>
            <DataTable table={table} />
            <table.FetchNextAlert />
            <table.InfiniteLoader />
          </table.AppTable>
        </CardContent>
      </Card>
    </div>
  );
}
