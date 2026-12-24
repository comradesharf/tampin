import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { expect, test } from "@rstest/core";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import {
  type ColumnDef,
  FlexRender,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { page } from "@rstest/browser";
import { act, render, renderHook } from "@rstest/browser-react";
import { type ReactNode, useEffect } from "react";
import {
  createAppColumnHelper,
  DataTable,
  routerSortingFeature,
  type RouterSortingOptions,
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

async function renderInRouter(element: ReactNode, initialEntry = "/") {
  const router = createTestRouter(initialEntry, () => (
    <I18nProvider i18n={i18n}>{element}</I18nProvider>
  ));
  return render(<RouterProvider router={router} />);
}

test("renders distinct row types with generic DataTable", async () => {
  await renderInRouter(
    <>
      <UsersTable data={[{ id: "u1", name: "Ada" }]} />
      <InvoicesTable data={[{ id: "i1", total: "$42.00" }]} />
    </>,
  );

  await expect.element(page.getByText("Name")).toBeVisible();
  await expect.element(page.getByText("Ada")).toBeVisible();
  await expect.element(page.getByText("Total")).toBeVisible();
  await expect.element(page.getByText("$42.00")).toBeVisible();
});

test("renders default empty state when no rows and emptyState is omitted", async () => {
  await renderInRouter(<UsersTable data={[]} />);

  await expect.element(page.getByText("No results found.")).toBeVisible();
});

test("falls back to default empty state when emptyState is null", async () => {
  await renderInRouter(<UsersTable data={[]} emptyState={null} />);

  await expect.element(page.getByText("No results found.")).toBeVisible();
});

test("renders custom emptyState when provided", async () => {
  await renderInRouter(
    <UsersTable data={[]} emptyState={<span>No matching records.</span>} />,
  );

  await expect.element(page.getByText("No matching records.")).toBeVisible();
  await expect.element(page.getByText("No results found.")).not.toBeVisible();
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

  await render(<RouterProvider router={router} />);

  await expect
    .poll(() => latestTable?.store.state.sorting)
    .toEqual([{ id: "role", desc: false }]);

  await act(async () => {
    latestTable?.getColumn("name")?.toggleSorting(true, true);
  });

  await expect
    .poll(() => router.state.location.search)
    .toEqual({
      page: 2,
      filter: "active",
      order_by: "role,first_name desc",
    });
  await expect
    .poll(() => latestTable?.store.state.sorting)
    .toEqual([
      { id: "role", desc: false },
      { id: "name", desc: true },
    ]);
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

  await render(<RouterProvider router={router} />);

  await expect
    .poll(() => latestTable?.store.state.sorting)
    .toEqual([{ id: "role", desc: true }]);

  await act(async () => {
    latestTable?.getColumn("role")?.clearSorting();
  });

  await expect
    .poll(() => router.state.location.search)
    .toEqual({
      q: "ada",
      sort: undefined,
    });
  await expect.poll(() => latestTable?.store.state.sorting).toEqual([]);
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
      ...(hookResult.sorting !== undefined
        ? { state: { sorting: hookResult.sorting } }
        : {}),
      ...(hookResult.onSortingChange
        ? { onSortingChange: hookResult.onSortingChange }
        : {}),
    });

    useEffect(() => {
      latestHookResult = hookResult;
      latestTable = table;
    });

    return null;
  }

  const router = createTestRouter("/?page=2&order_by=role", () => <Harness />);

  await render(<RouterProvider router={router} />);

  await expect.poll(() => latestHookResult?.sorting).toBeUndefined();
  await expect.poll(() => latestHookResult?.onSortingChange).toBeUndefined();
  await expect.poll(() => latestTable?.store.state.sorting).toEqual([]);

  await act(async () => {
    latestTable?.getColumn("name")?.toggleSorting(true, true);
  });

  await expect
    .poll(() => latestTable?.store.state.sorting)
    .toEqual([{ id: "name", desc: true }]);
  await expect
    .poll(() => router.state.location.search)
    .toEqual({
      page: 2,
      order_by: "role",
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

  await render(<RouterProvider router={router} />);

  await expect
    .poll(() => latestTable?.store.state.sorting)
    .toEqual([{ id: "name", desc: true }]);

  await act(async () => {
    latestTable?.getColumn("id")?.toggleSorting(false, true);
  });

  await expect
    .poll(() => router.state.location.search)
    .toEqual({
      order_by: "first_name desc",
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
  await render(<RouterProvider router={router} />);

  await expect.poll(() => uncontrolledTable?.store.state.sorting).toEqual([]);
  await expect
    .poll(() => controlledTable?.store.state.sorting)
    .toEqual([{ id: "name", desc: true }]);

  await act(async () => {
    uncontrolledTable?.getColumn("name")?.toggleSorting(false);
    controlledTable?.getColumn("name")?.toggleSorting(false);
  });

  await expect
    .poll(() => uncontrolledTable?.store.state.sorting)
    .toEqual([{ id: "name", desc: false }]);
  await expect.poll(() => calls).toEqual([[{ id: "name", desc: false }]]);
  await expect
    .poll(() => router.state.location.search)
    .toEqual({ order_by: "name" });
});

test("routerSortingFeature falls back to internal state when used without useRouterSorting", async () => {
  const { result } = await renderHook(() =>
    useTable({
      features: sortFeatures,
      data: sortData,
      columns: sortColumns,
      manualSorting: true,
    }),
  );

  await act(async () => {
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

test("routerSortingFeature automatically wraps sortable leaf headers and skips non-sortable and group headers", async () => {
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

  await render(
    <I18nProvider i18n={i18n}>
      <HeaderHarness defs={defs} />
    </I18nProvider>,
  );

  await expect
    .element(page.getByRole("button", { name: "Name", exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Role label" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "omitted" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Custom" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Grouped Name" }))
    .toBeVisible();

  await expect.element(page.getByText("ID", { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "ID" }))
    .not.toBeVisible();

  await expect.element(page.getByText("Actions")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Actions" }))
    .not.toBeVisible();

  await expect.element(page.getByText("Identity")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Identity" }))
    .not.toBeVisible();
});

test("routerSortingFeature hides sort dropdown on columns without meta.sortField when URL syncing is enabled", async () => {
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

  await render(
    <I18nProvider i18n={i18n}>
      <HeaderHarness defs={defs} routerSorting={{ syncSearchParams: true }} />
    </I18nProvider>,
  );

  await expect
    .element(page.getByRole("button", { name: "Name", exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Display Enabled" }))
    .toBeVisible();

  await expect.element(page.getByText("Role")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Role" }))
    .not.toBeVisible();

  await expect.element(page.getByText("ID", { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "ID" }))
    .not.toBeVisible();

  await expect.element(page.getByText("Display No Flag")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Display No Flag" }))
    .not.toBeVisible();
});
