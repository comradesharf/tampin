import {
  type AppReactTable,
  createTableHook,
  metaHelper,
  type RowData,
  tableFeatures,
  type TableState,
} from "@tanstack/react-table";
import { Activity, type ReactNode, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Trans } from "@lingui/react/macro";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface TableMeta {
  query: {
    hasNextPage: boolean;
    isFetching: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: (opts?: { cancelRefetch: boolean }) => Promise<unknown>;
    error: Error | null;
  };
}

const features = tableFeatures({
  tableMeta: metaHelper<TableMeta>(),
});

function InfiniteLoader() {
  const table = useTableContext();

  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } =
    table.options.meta?.query ?? {};

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasNextPage || isFetching || isFetchNextPageError) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void fetchNextPage?.({ cancelRefetch: false });
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetching, isFetchNextPageError]);

  return (
    <Activity mode={hasNextPage ? "visible" : "hidden"}>
      <div ref={sentinelRef} className="flex justify-center">
        <Button
          variant="outline"
          disabled={isFetching}
          onClick={() => {
            if (!isFetching) {
              void fetchNextPage?.({ cancelRefetch: false });
            }
          }}
        >
          {isFetching ? <Trans>Loading…</Trans> : <Trans>Load more</Trans>}
        </Button>
      </div>
    </Activity>
  );
}

function FetchNextAlert() {
  const table = useTableContext();

  const { isFetchNextPageError, error } = table.options.meta?.query ?? {};

  if (!isFetchNextPageError) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <AlertDescription>{error?.message}</AlertDescription>
    </Alert>
  );
}

const cellComponents = {};
const headerComponents = {};
const tableComponents = {
  InfiniteLoader,
  FetchNextAlert,
};

export const {
  createAppColumnHelper,
  useAppTable,
  useTableContext,
  useCellContext,
  useHeaderContext,
} = createTableHook({
  features,
  getRowId: (row, index) => row.id ?? String(index),
  cellComponents,
  headerComponents,
  tableComponents,
});

export interface DataTableProps<
  TData extends RowData,
  TSelected = TableState<typeof features>,
> {
  table: AppReactTable<
    typeof features,
    TData,
    TSelected,
    typeof tableComponents,
    typeof cellComponents,
    typeof headerComponents
  >;
  emptyState?: ReactNode;
}

export function DataTable<
  TData extends RowData,
  TSelected = TableState<typeof features>,
>({ table, emptyState }: DataTableProps<TData, TSelected>) {
  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <table.AppHeader key={header.id} header={header}>
                {(header) => (
                  <TableHead className="first:pl-4 last:pr-4">
                    {header.isPlaceholder ? null : <header.FlexRender />}
                  </TableHead>
                )}
              </table.AppHeader>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.length === 0 && (
          <TableRow>
            <TableCell
              colSpan={table.getAllColumns().length}
              className="py-12 text-center text-muted-foreground"
            >
              {emptyState ?? <Trans>No results found.</Trans>}
            </TableCell>
          </TableRow>
        )}
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getAllCells().map((cell) => (
              <table.AppCell key={cell.id} cell={cell}>
                {(cell) => (
                  <TableCell key={cell.id}>
                    <cell.FlexRender />
                  </TableCell>
                )}
              </table.AppCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
