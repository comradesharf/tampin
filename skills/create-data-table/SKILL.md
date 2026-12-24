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

2. Validate the `order_by` route search parameter with `readOrder`:

```ts
export const Route = createFileRoute("/data-table")({
  validateSearch: (search: Record<string, unknown>) => ({
    order_by: readOrder(search.order_by, sortFields),
  }),
  component: RouteComponent,
});
```

3. Define columns at module scope or in `useMemo` with `createAppColumnHelper<Row>()`. Use `header: ({ header }) => <header.ColumnHeader title={<Trans>…</Trans>} />` for headers.
   - Set `enableSorting: true` explicitly on `columnHelper.display` columns (TanStack Table disables sorting on display columns by default).
   - Set `enableSorting: false` on `columnHelper.accessor` columns that should not be sortable (`ColumnHeader` renders plain text without a dropdown menu).
4. Convert the URL `order_by` value to `SortingState` with `orderByToSortingState(order_by, sortFields)` and pass `orderBy: order_by ?? ""` to Connect Query:
   - **Paginated**: use `useInfiniteQuery` with `pageParamKey` and `getNextPageParam`, and flatten `query.data?.pages` in `useMemo`.
   - **Unpaginated**: use `useQuery` and read the list directly from `query.data`.
5. Create the table with `useAppTable({ data, columns, state: { sorting }, onSortingChange, ... })`. Update the URL search param in `onSortingChange` using `sortingStateToOrderBy`:

```ts
const table = useAppTable({
  data: rows,
  columns,
  state: { sorting },
  onSortingChange: (updater) => {
    const nextOrderBy = sortingStateToOrderBy(updater, sorting, sortFields);
    void navigate({
      search: (prev) => ({ ...prev, order_by: nextOrderBy }),
      replace: true,
    });
  },
  meta: { query }, // omit for unpaginated tables
});
```

Rows default to `row.id ?? String(index)` as their ID; pass `getRowId` (for example `getRowId: (row) => String(row.role)`) when rows lack an `id` field. Manual sorting (`manualSorting: true`) and `aria-sort` on `<TableHead>` are built into `DataTable`. `ColumnHeader` renders a dropdown menu with `Asc`, `Desc`, and `Clear` actions.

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
