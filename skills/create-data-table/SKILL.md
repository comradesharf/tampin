---
name: create-data-table
description: Create Tampin data tables with TanStack Table v9, Connect Query infinite pagination, and Lingui labels.
---

# Create a Tampin data table

View the example block without installing it, or swap `view` for `add` to install it:

```sh
npx shadcn@latest view comradesharf/tampin/list-users
```

## Usage

Import `DataTable`, `createAppColumnHelper`, and `useAppTable` from `@/components/tampin/ui/data-table` (see `src/routes/data-table.tsx`).

1. Define columns at module scope or in `useMemo` with `createAppColumnHelper<Row>()`. Use `columnHelper.accessor` for row fields and `columnHelper.display` for computed columns, with `<Trans>` headers.
2. Fetch paginated rows with Connect Query's `useInfiniteQuery` using `pageParamKey` and `getNextPageParam`. Flatten `query.data?.pages` in `useMemo`.
3. Create the table with `useAppTable({ data, columns, meta: { query } })`. Rows use `row.id ?? String(index)` as their ID. Pass `hasNextPage`, `isFetching`, `isFetchNextPageError`, `fetchNextPage`, and `error` in `meta.query` when using pagination.
4. Render `DataTable`, `table.FetchNextAlert`, and `table.InfiniteLoader` inside `table.AppTable`:

```tsx
<table.AppTable>
  <DataTable table={table} emptyState={<Trans>No users yet.</Trans>} />
  <table.FetchNextAlert />
  <table.InfiniteLoader />
</table.AppTable>
```

`emptyState` is optional and defaults to `<Trans>No results found.</Trans>`. `InfiniteLoader` auto-loads via `IntersectionObserver` (200px root margin) and pauses when `isFetching` or `isFetchNextPageError` is true. Omit `FetchNextAlert` and `InfiniteLoader` for non-paginated tables.
