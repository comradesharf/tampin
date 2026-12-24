import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { expect, test } from "@rstest/core";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import {
  type ColumnDef,
  FlexRender,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, useEffect } from "react";
import {
  DataTable,
  type RouterSortingOptions,
  createAppColumnHelper,
  routerSortingFeature,
  useAppTable,
  useRouterSorting,
} from "@/components/tampin/ui/data-table";
import type { SortFieldMap } from "@/lib/table-sorting";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

interface UserRow {
  id: string;
  name: string;
}

interface InvoiceRow {
  id: string;
  total: string;
}

const userColumnHelper = createAppColumnHelper<UserRow>();
const userColumns = userColumnHelper.columns([
  userColumnHelper.accessor("name", {
    header: "Name",
    cell: (info) => info.getValue(),
  }),
]);

const invoiceColumnHelper = createAppColumnHelper<InvoiceRow>();
const invoiceColumns = invoiceColumnHelper.columns([
  invoiceColumnHelper.accessor("total", {
    header: "Total",
    cell: (info) => info.getValue(),
  }),
]);

function UsersTable({
  data,
  emptyState,
}: {
  data: UserRow[];
  emptyState?: ReactNode;
}) {
  const table = useAppTable({ data, columns: userColumns });
  return <DataTable table={table} emptyState={emptyState} />;
}

function InvoicesTable({ data }: { data: InvoiceRow[] }) {
  const table = useAppTable({ data, columns: invoiceColumns }, (state) => ({
    rowCount: Object.keys(state).length,
  }));
  return <DataTable table={table} />;
}

test("renders distinct row types with generic DataTable", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[{ id: "u1", name: "Ada" }]} />
      <InvoicesTable data={[{ id: "i1", total: "$42.00" }]} />
    </I18nProvider>,
  );

  expect(view.getByText("Name")).toBeTruthy();
  expect(view.getByText("Ada")).toBeTruthy();
  expect(view.getByText("Total")).toBeTruthy();
  expect(view.getByText("$42.00")).toBeTruthy();
});

test("renders default empty state when no rows and emptyState is omitted", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} />
    </I18nProvider>,
  );

  expect(view.getByText("No results found.")).toBeTruthy();
});

test("falls back to default empty state when emptyState is null", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} emptyState={null} />
    </I18nProvider>,
  );

  expect(view.getByText("No results found.")).toBeTruthy();
});

test("renders custom emptyState when provided", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} emptyState={<span>No matching records.</span>} />
    </I18nProvider>,
  );

  expect(view.getByText("No matching records.")).toBeTruthy();
  expect(view.queryByText("No results found.")).toBeNull();
});

interface SortRow {
  id: string;
  name: string;
  role: string;
}

const sortFields = {
  name: "first_name",
  role: "role",
} as const satisfies SortFieldMap;

const sortFeatures = tableFeatures({
  rowSortingFeature,
  routerSortingFeature,
});

const sortColumns: ColumnDef<typeof sortFeatures, SortRow, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "role", header: "Role" },
];

const sortData: SortRow[] = [{ id: "1", name: "Ada", role: "admin" }];

function createTestRouter(initialEntry: string, component: () => ReactNode) {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    validateSearch: (search: Record<string, unknown>) => search,
    component,
  });
  return createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
}

function RouterSortingHarness({
  config,
  onReady,
}: {
  config: RouterSortingOptions | undefined;
  onReady: (
    table: ReturnType<typeof useTable<typeof sortFeatures, SortRow>>,
  ) => void;
}) {
  const { sorting, onSortingChange } = useRouterSorting(config);
  const table = useTable({
    features: sortFeatures,
    data: sortData,
    columns: sortColumns,
    manualSorting: true,
    state: sorting !== undefined ? { sorting } : undefined,
    onSortingChange,
  });

  useEffect(() => {
    onReady(table);
  });

  return null;
}

test("useRouterSorting reads search param, updates multi-column order_by, and preserves other params", async () => {
  let latestTable:
    ReturnType<typeof useTable<typeof sortFeatures, SortRow>> | undefined;
  const router = createTestRouter(
    "/?page=2&filter=active&order_by=role",
    () => (
      <RouterSortingHarness
        config={{ fields: sortFields }}
        onReady={(table) => {
          latestTable = table;
        }}
      />
    ),
  );

  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(latestTable?.store.state.sorting).toEqual([
      { id: "role", desc: false },
    ]);
  });

  await act(async () => {
    latestTable?.getColumn("name")?.toggleSorting(true, true);
  });

  await waitFor(() => {
    expect(router.state.location.search).toEqual({
      page: 2,
      filter: "active",
      order_by: "role,first_name desc",
    });
    expect(latestTable?.store.state.sorting).toEqual([
      { id: "role", desc: false },
      { id: "name", desc: true },
    ]);
  });
});

test("useRouterSorting supports custom searchParam and drops invalid or duplicate clauses", async () => {
  let latestTable:
    ReturnType<typeof useTable<typeof sortFeatures, SortRow>> | undefined;
  const router = createTestRouter(
    "/?q=ada&sort=role%20desc,invalid,role",
    () => (
      <RouterSortingHarness
        config={{
          fields: sortFields,
          searchParam: "sort",
          replace: false,
          resetScroll: true,
        }}
        onReady={(table) => {
          latestTable = table;
        }}
      />
    ),
  );

  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(latestTable?.store.state.sorting).toEqual([
      { id: "role", desc: true },
    ]);
  });

  await act(async () => {
    latestTable?.getColumn("role")?.clearSorting();
  });

  await waitFor(() => {
    expect(router.state.location.search).toEqual({
      q: "ada",
      sort: undefined,
    });
    expect(latestTable?.store.state.sorting).toEqual([]);
  });
});

test("routerSortingFeature falls back to internal state when used without useRouterSorting", () => {
  const { result } = renderHook(() =>
    useTable({
      features: sortFeatures,
      data: sortData,
      columns: sortColumns,
      manualSorting: true,
    }),
  );

  act(() => {
    result.current.getColumn("name")?.toggleSorting(false);
  });

  expect(result.current.store.state.sorting).toEqual([
    { id: "name", desc: false },
  ]);
});

function HeaderHarness({
  defs,
}: {
  defs: ColumnDef<typeof sortFeatures, SortRow, unknown>[];
}) {
  const table = useTable({
    features: sortFeatures,
    data: sortData,
    columns: defs,
    manualSorting: true,
  });

  return (
    <table>
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id}>
            {group.headers.map((header) => (
              <th key={header.id}>
                {header.isPlaceholder ? null : <FlexRender header={header} />}
              </th>
            ))}
          </tr>
        ))}
      </thead>
    </table>
  );
}

test("routerSortingFeature automatically wraps sortable leaf headers and skips non-sortable and group headers", () => {
  const defs: ColumnDef<typeof sortFeatures, SortRow, unknown>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "role", header: () => <span>Role label</span> },
    { id: "omitted", accessorFn: (row) => row.name },
    { accessorKey: "id", header: "ID", enableSorting: false },
    { id: "actions", header: "Actions" },
    {
      id: "sortableDisplay",
      header: "Custom",
      enableSorting: true,
    },
    {
      id: "identity",
      header: "Identity",
      columns: [
        {
          id: "groupedName",
          accessorFn: (row) => row.name,
          header: "Grouped Name",
        },
      ],
    },
  ];

  const view = render(
    <I18nProvider i18n={i18n}>
      <HeaderHarness defs={defs} />
    </I18nProvider>,
  );

  expect(view.getByRole("button", { name: "Name" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Role label" })).toBeTruthy();
  expect(view.getByRole("button", { name: "omitted" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Custom" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Grouped Name" })).toBeTruthy();

  expect(view.getByText("ID")).toBeTruthy();
  expect(view.queryByRole("button", { name: "ID" })).toBeNull();

  expect(view.getByText("Actions")).toBeTruthy();
  expect(view.queryByRole("button", { name: "Actions" })).toBeNull();

  expect(view.getByText("Identity")).toBeTruthy();
  expect(view.queryByRole("button", { name: "Identity" })).toBeNull();
});
