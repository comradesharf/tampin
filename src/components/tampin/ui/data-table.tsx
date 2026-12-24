import {
  type AppReactTable,
  createTableHook,
  metaHelper,
  type RowData,
  rowSortingFeature,
  tableFeatures,
  type TableState,
} from "@tanstack/react-table";
import { Activity, type ReactNode, useEffect, useRef } from "react";
import { Trans } from "@lingui/react/macro";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  XIcon,
} from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface TableMeta {
  query?: {
    hasNextPage: boolean;
    isFetching: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: (opts?: { cancelRefetch: boolean }) => Promise<unknown>;
    error: Error | null;
  };
}

const features = tableFeatures({
  tableMeta: metaHelper<TableMeta>(),
  rowSortingFeature,
});

export type DataTableFeatures = typeof features;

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

export interface ColumnHeaderProps {
  title: ReactNode;
  className?: string;
}

function ColumnHeader({ title, className }: ColumnHeaderProps) {
  const table = useTableContext();
  const { column } = useHeaderContext();

  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>;
  }

  return (
    <table.Subscribe
      selector={(state) => {
        const columnSort = state.sorting?.find((s) => s.id === column.id);
        return columnSort ? (columnSort.desc ? "desc" : "asc") : false;
      }}
    >
      {(sorted) => (
        <div className={cn("flex items-center gap-2", className)}>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 data-open:bg-accent"
                />
              }
            >
              <span>{title}</span>
              {sorted === "desc" ? (
                <ArrowDownIcon />
              ) : sorted === "asc" ? (
                <ArrowUpIcon />
              ) : (
                <ChevronsUpDownIcon />
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
                <ArrowUpIcon />
                <Trans>Asc</Trans>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
                <ArrowDownIcon />
                <Trans>Desc</Trans>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!sorted}
                onClick={() => column.clearSorting()}
              >
                <XIcon />
                <Trans>Clear</Trans>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </table.Subscribe>
  );
}

const cellComponents = {};
const headerComponents = {
  ColumnHeader,
};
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
  manualSorting: true,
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
              <table.AppHeader
                key={header.id}
                header={header}
                selector={(state) => {
                  const columnSort = state.sorting?.find(
                    (s) => s.id === header.column.id,
                  );
                  return columnSort
                    ? columnSort.desc
                      ? "desc"
                      : "asc"
                    : false;
                }}
              >
                {(header, sorted) => (
                  <TableHead
                    className="first:pl-4 last:pr-4"
                    aria-sort={
                      sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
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
