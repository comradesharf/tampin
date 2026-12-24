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

Import `DataTable`, `createAppColumnHelper`, and `useAppTable` from `@/components/tampin/ui/data-table`, and sorting helpers from `@/lib/table-sorting` (see `src/routes/data-table.tsx` for paginated and `src/routes/data-table-sorted.tsx` for unpaginated).

### React Compiler

Check whether the project has React Compiler enabled (for example, `reactCompiler: true` in `rsbuild.config.ts`, `babel-plugin-react-compiler`, or the framework's React Compiler option):

- **Enabled**: do not add explicit `useMemo` or `useCallback` when writing new data table code, and remove existing `useMemo` and `useCallback` wrappers (plus any unused `react` imports) from copied or installed `data-table`, `list-users`, and `list-roles` files.
- **Not enabled**: keep explicit `useMemo` and `useCallback` as in the registry examples (for example, memoizing component-scoped `columns`, derived `rows`, and sorting callbacks).

1. Define a `SortFieldMap` mapping TanStack Table column IDs to AIP-132 snake_case proto field names:

```ts
const sortFields = {
  name: "first_name",
  email: "email",
  role: "role",
  isVerified: "is_verified",
  savingsAmount: "savings_amount",
} as const satisfies SortFieldMap;
```

2. Validate the `order_by` route search parameter with `readOrder` (supports comma-separated multi-column AIP-132 values; invalid or duplicate clauses are dropped):

```ts
export const Route = createFileRoute("/data-table")({
  validateSearch: (search: Record<string, unknown>) => ({
    order_by: readOrder(search.order_by, sortFields),
  }),
  component: RouteComponent,
});
```

3. Define columns at module scope (or inline if React Compiler is enabled; otherwise wrap in `useMemo`) with `createAppColumnHelper<Row>()`. Write plain headers such as `header: () => <Trans>…</Trans>` (or strings); `routerSortingFeature` automatically wraps sortable leaf column headers with `ColumnHeader`.
   - Set `enableSorting: true` explicitly on `columnHelper.display` columns (TanStack Table disables sorting on display columns by default).
   - Set `enableSorting: false` on `columnHelper.accessor` columns that should not be sortable (they render plain header content without a dropdown menu).
   - Group columns are not wrapped. `ColumnHeader` remains registered on `headerComponents` for custom layouts.
4. Pass `orderBy: order_by ?? ""` from `Route.useSearch()` to Connect Query:
   - **Paginated**: use `useInfiniteQuery` with `pageParamKey` and `getNextPageParam`, and flatten `query.data?.pages` directly if React Compiler is enabled (or in `useMemo` otherwise).
   - **Unpaginated**: use `useQuery` and read the list directly from `query.data`.
5. Create the table with `useAppTable({ data, columns, routerSorting: { fields }, ... })`. `useAppTable` reads the sorting search param via `useSearch` and updates it via `useNavigate` automatically (defaults to `searchParam: "order_by"` and `replace: true`, with optional `resetScroll`):

```ts
const table = useAppTable({
  data: rows,
  columns,
  routerSorting: {
    fields: sortFields,
    // Optional overrides:
    // searchParam: "order_by",
    // replace: true,
    // resetScroll: false,
  },
  meta: { query }, // omit for unpaginated tables
});
```

Rows default to `row.id ?? String(index)` as their ID; pass `getRowId` (for example `getRowId: (row) => String(row.role)`) when rows lack an `id` field. Manual sorting (`manualSorting: true`), `routerSortingFeature`, and `aria-sort` on `<TableHead>` are built into `DataTable`. `ColumnHeader` renders a dropdown menu with multi-sort `Asc`, `Desc` (preserving other sorted columns), and `Clear` (removing only that column) actions.

6. Render `DataTable` inside `table.AppTable`:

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
