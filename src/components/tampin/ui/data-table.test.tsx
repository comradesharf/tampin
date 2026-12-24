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

const sortFeatures = tableFeatures({
  rowSortingFeature,
  routerSortingFeature,
});

const sortColumns: ColumnDef<typeof sortFeatures, SortRow, unknown>[] = [
  { accessorKey: "name", header: "Name", meta: { sortField: "first_name" } },
  { accessorKey: "role", header: "Role", meta: { sortField: "role" } },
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
  columns = sortColumns,
  config,
  onReady,
}: {
  columns?: ColumnDef<typeof sortFeatures, SortRow, unknown>[];
  config: RouterSortingOptions | undefined;
  onReady: (
    table: ReturnType<typeof useTable<typeof sortFeatures, SortRow>>,
  ) => void;
}) {
  const { sorting, onSortingChange } = useRouterSorting(columns, config);
  const table = useTable({
    features: sortFeatures,
    data: sortData,
    columns,
    manualSorting: true,
    routerSorting: config,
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
        config={{ syncSearchParams: true }}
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

test("useRouterSorting ignores search params and leaves URL unchanged when syncSearchParams is false", async () => {
  let latestTable:
    ReturnType<typeof useTable<typeof sortFeatures, SortRow>> | undefined;
  let latestHookResult:
    | ReturnType<typeof useRouterSorting<typeof sortFeatures, SortRow>>
    | undefined;

  function Harness() {
    const hookResult = useRouterSorting(sortColumns, {
      syncSearchParams: false,
    });
    const table = useTable({
      features: sortFeatures,
      data: sortData,
      columns: sortColumns,
      manualSorting: true,
      state:
        hookResult.sorting !== undefined
          ? { sorting: hookResult.sorting }
          : undefined,
      onSortingChange: hookResult.onSortingChange,
    });

    useEffect(() => {
      latestHookResult = hookResult;
      latestTable = table;
    });

    return null;
  }

  const router = createTestRouter("/?page=2&order_by=role", () => <Harness />);

  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(latestHookResult?.sorting).toBeUndefined();
    expect(latestHookResult?.onSortingChange).toBeUndefined();
    expect(latestTable?.store.state.sorting).toEqual([]);
  });

  await act(async () => {
    latestTable?.getColumn("name")?.toggleSorting(true, true);
  });

  await waitFor(() => {
    expect(latestTable?.store.state.sorting).toEqual([
      { id: "name", desc: true },
    ]);
    expect(router.state.location.search).toEqual({
      page: 2,
      order_by: "role",
    });
  });
});

test("useRouterSorting ignores columns without meta.sortField and discovers nested group leaf columns", async () => {
  const mixedColumns: ColumnDef<typeof sortFeatures, SortRow, unknown>[] = [
    { accessorKey: "id", header: "ID" },
    {
      id: "identity",
      header: "Identity",
      columns: [
        {
          accessorKey: "name",
          header: "Name",
          meta: { sortField: "first_name" },
        },
        {
          accessorKey: "role",
          header: "Role",
        },
      ],
    },
  ];
  let latestTable:
    ReturnType<typeof useTable<typeof sortFeatures, SortRow>> | undefined;
  const router = createTestRouter(
    "/?order_by=first_name%20desc,id,role",
    () => (
      <RouterSortingHarness
        columns={mixedColumns}
        config={{ syncSearchParams: true }}
        onReady={(table) => {
          latestTable = table;
        }}
      />
    ),
  );

  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(latestTable?.store.state.sorting).toEqual([
      { id: "name", desc: true },
    ]);
  });

  await act(async () => {
    latestTable?.getColumn("id")?.toggleSorting(false, true);
  });

  await waitFor(() => {
    expect(router.state.location.search).toEqual({
      order_by: "first_name desc",
    });
  });
});

test("useAppTable with syncSearchParams false uses internal state and honors controlled overrides", async () => {
  let uncontrolledTable: ReturnType<typeof useAppTable<UserRow>> | undefined;
  let controlledTable: ReturnType<typeof useAppTable<UserRow>> | undefined;
  const calls: unknown[] = [];

  function Harness() {
    const t1 = useAppTable({
      data: [{ id: "u1", name: "Ada" }],
      columns: userColumns,
      routerSorting: { syncSearchParams: false },
    });
    const t2 = useAppTable({
      data: [{ id: "u1", name: "Ada" }],
      columns: userColumns,
      routerSorting: { syncSearchParams: false },
      state: { sorting: [{ id: "name", desc: true }] },
      onSortingChange: (updater) => {
        calls.push(
          typeof updater === "function"
            ? updater([{ id: "name", desc: true }])
            : updater,
        );
      },
    });

    useEffect(() => {
      uncontrolledTable = t1;
      controlledTable = t2;
    });

    return null;
  }

  const router = createTestRouter("/?order_by=name", () => <Harness />);
  render(<RouterProvider router={router} />);

  await waitFor(() => {
    expect(uncontrolledTable?.store.state.sorting).toEqual([]);
    expect(controlledTable?.store.state.sorting).toEqual([
      { id: "name", desc: true },
    ]);
  });

  await act(async () => {
    uncontrolledTable?.getColumn("name")?.toggleSorting(false);
    controlledTable?.getColumn("name")?.toggleSorting(false);
  });

  await waitFor(() => {
    expect(uncontrolledTable?.store.state.sorting).toEqual([
      { id: "name", desc: false },
    ]);
    expect(calls).toEqual([[{ id: "name", desc: false }]]);
    expect(router.state.location.search).toEqual({ order_by: "name" });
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
  routerSorting,
}: {
  defs: ColumnDef<typeof sortFeatures, SortRow, unknown>[];
  routerSorting?: RouterSortingOptions;
}) {
  const table = useTable({
    features: sortFeatures,
    data: sortData,
    columns: defs,
    manualSorting: true,
    routerSorting,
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

test("routerSortingFeature hides sort dropdown on columns without meta.sortField when URL syncing is enabled", () => {
  const defs: ColumnDef<typeof sortFeatures, SortRow, unknown>[] = [
    { accessorKey: "name", header: "Name", meta: { sortField: "first_name" } },
    { accessorKey: "role", header: "Role" },
    {
      accessorKey: "id",
      header: "ID",
      enableSorting: false,
      meta: { sortField: "id" },
    },
    {
      id: "displayNoFlag",
      header: "Display No Flag",
      meta: { sortField: "display_field" },
    },
    {
      id: "displayEnabled",
      header: "Display Enabled",
      enableSorting: true,
      meta: { sortField: "display_enabled" },
    },
  ];

  const view = render(
    <I18nProvider i18n={i18n}>
      <HeaderHarness defs={defs} routerSorting={{ syncSearchParams: true }} />
    </I18nProvider>,
  );

  expect(view.getByRole("button", { name: "Name" })).toBeTruthy();
  expect(view.getByRole("button", { name: "Display Enabled" })).toBeTruthy();

  expect(view.getByText("Role")).toBeTruthy();
  expect(view.queryByRole("button", { name: "Role" })).toBeNull();

  expect(view.getByText("ID")).toBeTruthy();
  expect(view.queryByRole("button", { name: "ID" })).toBeNull();

  expect(view.getByText("Display No Flag")).toBeTruthy();
  expect(view.queryByRole("button", { name: "Display No Flag" })).toBeNull();
});
