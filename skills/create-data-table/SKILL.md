---
name: create-data-table
description: Create Tampin data tables with TanStack Table v9, AIP-132 sorting, Connect Query (paginated or unpaginated), and Lingui labels.
---

# Create a Tampin data table

View an example block without installing it, or swap `view` for `add` to install it:

```sh
# Paginated, sortable table (useInfiniteQuery)
npx shadcn@latest view comradesharf/tampin/list-users

# Unpaginated, sortable table (useQuery)
npx shadcn@latest view comradesharf/tampin/list-roles
```

## Usage

Import `DataTable`, `createAppColumnHelper`, and `useAppTable` from `@/components/tampin/ui/data-table` (see `src/routes/data-table.tsx` for paginated and `src/routes/data-table-sorted.tsx` for unpaginated).

### React Compiler

Check whether the project has React Compiler enabled (for example, `reactCompiler: true` in `rsbuild.config.ts`, `babel-plugin-react-compiler`, or the framework's React Compiler option):

- **Enabled**: do not add explicit `useMemo` or `useCallback` when writing new data table code, and remove existing `useMemo` and `useCallback` wrappers (plus any unused `react` imports) from copied or installed `data-table`, `list-users`, and `list-roles` files.
- **Not enabled**: keep explicit `useMemo` and `useCallback` as in the registry examples (for example, memoizing component-scoped `columns`, derived `rows`, and sorting callbacks).

1. Validate the `order_by` route search parameter as a raw optional string (invalid or unknown clauses are dropped by `useRouterSorting` using the column definitions):

```ts
export const Route = createFileRoute("/data-table")({
  validateSearch: (search: Record<string, unknown>) => ({
    order_by: typeof search.order_by === "string" ? search.order_by : undefined,
  }),
  component: RouteComponent,
});
```

2. Define columns at module scope (or inline if React Compiler is enabled; otherwise wrap in `useMemo`) with `createAppColumnHelper<Row>()`. Configure each sortable column's AIP-132 snake_case proto field name via `meta: { sortField: "..." }`. Write plain headers such as `header: () => <Trans>…</Trans>` (or strings); `routerSortingFeature` automatically wraps sortable leaf column headers with `ColumnHeader`.
   - When URL syncing is enabled, only columns with `meta.sortField` participate in URL sorting and render the sort dropdown.
   - Set `enableSorting: true` explicitly on `columnHelper.display` columns alongside `meta: { sortField: "..." }` (TanStack Table disables sorting on display columns by default).
   - Set `enableSorting: false` on `columnHelper.accessor` columns that should not be sortable (they render plain header content without a dropdown menu even if `meta.sortField` is present).
   - Group columns are not wrapped, though leaf columns inside them with `meta.sortField` are still discovered. `ColumnHeader` remains registered on `headerComponents` for custom layouts.
3. Pass `orderBy: order_by ?? ""` from `Route.useSearch()` to Connect Query:
   - **Paginated**: use `useInfiniteQuery` with `pageParamKey` and `getNextPageParam`, and flatten `query.data?.pages` directly if React Compiler is enabled (or in `useMemo` otherwise).
   - **Unpaginated**: use `useQuery` and read the list directly from `query.data`.
4. Create the table with `useAppTable({ data, columns, routerSorting: { syncSearchParams: true }, ... })`. When `routerSorting` is provided, `useAppTable` reads the sorting search param via `useSearch` and updates it via `useNavigate` automatically (defaults to `syncSearchParams: true`, `searchParam: "order_by"`, and `replace: true`, with optional `resetScroll`). Omit `routerSorting` or set `syncSearchParams: false` when a table does not need URL search params to track sorting — sorting falls back to TanStack Table's internal state (while still honoring caller-provided `state.sorting` / `onSortingChange` and keeping `manualSorting: true` unless overridden):

```ts
const table = useAppTable({
  data: rows,
  columns,
  routerSorting: {
    syncSearchParams: true,
    // Optional overrides:
    // searchParam: "order_by",
    // replace: true,
    // resetScroll: false,
  },
  meta: { query }, // omit for unpaginated tables
});

// Or disable URL search param syncing:
const localTable = useAppTable({
  data: rows,
  columns,
  routerSorting: {
    syncSearchParams: false,
  },
});
```

Rows default to `row.id ?? String(index)` as their ID; pass `getRowId` (for example `getRowId: (row) => String(row.role)`) when rows lack an `id` field. Manual sorting (`manualSorting: true`), `routerSortingFeature`, and `aria-sort` on `<TableHead>` are built into `DataTable`. `ColumnHeader` renders a dropdown menu with multi-sort `Asc`, `Desc` (preserving other sorted columns), and `Clear` (removing only that column) actions.

5. Render `DataTable` inside `table.AppTable`:

```tsx
{
  /* Paginated */
}
<table.AppTable>
  <DataTable table={table} emptyState={<Trans>No users yet.</Trans>} />
  <table.FetchNextAlert />
  <table.InfiniteLoader />
</table.AppTable>;

{
  /* Unpaginated */
}
{
  errorMessage && (
    <Alert variant="destructive">
      <AlertDescription>{errorMessage}</AlertDescription>
    </Alert>
  );
}
<table.AppTable>
  <DataTable table={table} />
</table.AppTable>;
```

`emptyState` is optional and defaults to `<Trans>No results found.</Trans>`. `InfiniteLoader` auto-loads via `IntersectionObserver` (200px root margin) and pauses when `isFetching` or `isFetchNextPageError` is true. Omit `FetchNextAlert`, `InfiniteLoader`, and `meta.query` for unpaginated tables, and render query errors with `<Alert variant="destructive">` instead.

For formatting numeric, currency, bigint, and protobuf `Timestamp` cell values, use `NumberFormatter`, `DateTimeFormatter`, and range variants, or `useFormatter` for string contexts such as `aria-label` (see `skills/formatters/SKILL.md`).
