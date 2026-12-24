import {
  type AppReactTable,
  type CellData,
  type Column,
  type ColumnDef,
  createTableHook,
  type HeaderContext,
  metaHelper,
  type RowData,
  rowSortingFeature,
  type SortingState,
  Subscribe,
  type Table as TanStackTable,
  type TableFeature,
  type TableFeatures,
  tableFeatures,
  type TableState,
  type Updater,
} from "@tanstack/react-table";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { cn } from "cn";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  XIcon,
} from "lucide-react";
import {
  Activity,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { Trans } from "@lingui/react/macro";
import {
  orderByToSortingState,
  readOrder,
  type SortFieldMap,
  sortingStateToOrderBy,
} from "@/lib/table-sorting";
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

export interface RouterSortingOptions {
  /** Enable syncing sorting state with URL search params. Defaults to `true`. */
  syncSearchParams?: boolean;
  /** Search param key to read and update. Defaults to `"order_by"`. */
  searchParam?: string;
  /** Replace the current history entry. Defaults to `true`. */
  replace?: boolean;
  /** Reset scroll position on sort navigation. Optional, forwarded when set. */
  resetScroll?: boolean;
}

export interface ColumnMeta {
  /** AIP-132 field name used when syncing this column with URL sorting. */
  sortField?: string;
}

export interface TableOptions_RouterSorting {
  routerSorting?: RouterSortingOptions;
}

declare module "@tanstack/react-table" {
  interface Plugins {
    routerSortingFeature: typeof routerSortingFeature;
  }

  interface FeatureSlotPrereqs {
    routerSortingFeature: "rowSortingFeature";
  }

  interface TableOptions_FeatureMap<
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    TFeatures extends TableFeatures,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    TData extends RowData,
  > {
    routerSortingFeature: TableOptions_RouterSorting;
  }
}

export interface SortableColumn {
  id: string;
  getCanSort: () => boolean;
  toggleSorting: (desc?: boolean, isMulti?: boolean) => void;
  clearSorting: () => void;
}

interface BaseColumnHeaderProps<
  TFeatures extends TableFeatures = TableFeatures,
  TData extends RowData = RowData,
> {
  table: TanStackTable<TFeatures, TData>;
  column: SortableColumn;
  title: ReactNode;
  className?: string;
}

function canRenderSortHeader<
  TFeatures extends TableFeatures,
  TData extends RowData,
>(table: TanStackTable<TFeatures, TData>, column: SortableColumn): boolean {
  const enableSorting = (column as { columnDef?: { enableSorting?: boolean } })
    .columnDef?.enableSorting;
  if (!column.getCanSort() && enableSorting !== true) {
    return false;
  }
  const routerSorting = (table.options as TableOptions_RouterSorting)
    .routerSorting;
  const isSyncEnabled = Boolean(
    routerSorting && routerSorting.syncSearchParams !== false,
  );
  if (!isSyncEnabled) {
    return true;
  }
  const sortField = (column as { columnDef?: { meta?: ColumnMeta } }).columnDef
    ?.meta?.sortField;
  return Boolean(sortField);
}

function BaseColumnHeader<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table,
  column,
  title,
  className,
}: BaseColumnHeaderProps<TFeatures, TData>) {
  if (!canRenderSortHeader(table, column)) {
    return <div className={cn(className)}>{title}</div>;
  }

  const setSorting = (updater: Updater<SortingState>) => {
    if ("setSorting" in table && typeof table.setSorting === "function") {
      table.setSorting(updater);
    }
  };

  return (
    <Subscribe
      source={table.store}
      selector={(state) => {
        const sorting = (state as { sorting?: SortingState }).sorting;
        const columnSort = sorting?.find((s) => s.id === column.id);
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
              <DropdownMenuItem
                onClick={() =>
                  setSorting((prev) =>
                    prev.some((s) => s.id === column.id)
                      ? prev.map((s) =>
                          s.id === column.id ? { ...s, desc: false } : s,
                        )
                      : [...prev, { id: column.id, desc: false }],
                  )
                }
              >
                <ArrowUpIcon />
                <Trans>Asc</Trans>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  setSorting((prev) =>
                    prev.some((s) => s.id === column.id)
                      ? prev.map((s) =>
                          s.id === column.id ? { ...s, desc: true } : s,
                        )
                      : [...prev, { id: column.id, desc: true }],
                  )
                }
              >
                <ArrowDownIcon />
                <Trans>Desc</Trans>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!sorted}
                onClick={() =>
                  setSorting((prev) => prev.filter((s) => s.id !== column.id))
                }
              >
                <XIcon />
                <Trans>Clear</Trans>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </Subscribe>
  );
}

const WRAPPED_HEADER = Symbol("routerSorting.wrappedHeader");

function wrapSortableHeader<
  TFeatures extends TableFeatures,
  TData extends RowData,
  TValue extends CellData,
>(column: Column<TFeatures, TData, TValue>) {
  if (column.columns.length > 0) {
    return;
  }

  const rawHeader = column.columnDef.header;
  if (typeof rawHeader === "function" && WRAPPED_HEADER in rawHeader) {
    return;
  }

  const wrapped = (context: HeaderContext<TFeatures, TData, TValue>) => {
    const title =
      typeof rawHeader === "function"
        ? rawHeader(context)
        : (rawHeader ?? context.column.id);

    const sortableColumn = context.column as unknown as SortableColumn;
    if (!canRenderSortHeader(context.table, sortableColumn)) {
      return title;
    }

    return (
      <BaseColumnHeader
        table={context.table}
        column={sortableColumn}
        title={title}
      />
    );
  };

  Object.defineProperty(wrapped, WRAPPED_HEADER, { value: true });

  column.columnDef = {
    ...column.columnDef,
    header: wrapped,
  } as ColumnDef<TFeatures, TData, TValue>;
}

function resolveColumnId(
  columnDef: Record<string, unknown>,
): string | undefined {
  if (typeof columnDef.id === "string") {
    return columnDef.id;
  }
  if (typeof columnDef.accessorKey === "string") {
    return columnDef.accessorKey.replaceAll(".", "_");
  }
  return undefined;
}

function extractSortFields(columns: ReadonlyArray<unknown>): SortFieldMap {
  const fields: Record<string, string> = {};

  const visit = (defs: ReadonlyArray<unknown>) => {
    for (const def of defs) {
      if (!def || typeof def !== "object") {
        continue;
      }
      const record = def as Record<string, unknown>;
      const nested = record.columns;
      if (Array.isArray(nested) && nested.length > 0) {
        visit(nested);
        continue;
      }
      const sortField = (record.meta as ColumnMeta | undefined)?.sortField;
      if (!sortField) {
        continue;
      }
      const id = resolveColumnId(record);
      if (id) {
        fields[id] = sortField;
      }
    }
  };

  visit(columns);
  return fields;
}

export function useRouterSorting<
  TFeatures extends TableFeatures,
  TData extends RowData,
>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ReadonlyArray<ColumnDef<TFeatures, TData, any>>,
  config?: RouterSortingOptions,
): {
  sorting: SortingState | undefined;
  onSortingChange: ((updater: Updater<SortingState>) => void) | undefined;
} {
  const navigate = useNavigate();
  const isSyncEnabled = Boolean(config && config.syncSearchParams !== false);
  const paramKey = config?.searchParam ?? "order_by";
  const rawOrder = useSearch({
    strict: false,
    select: (search) =>
      isSyncEnabled ? (search as Record<string, unknown>)[paramKey] : undefined,
  });

  const fields = useMemo(() => extractSortFields(columns), [columns]);

  const sorting = useMemo(() => {
    if (!config || config.syncSearchParams === false) {
      return undefined;
    }
    const orderBy = readOrder(rawOrder, fields);
    return orderByToSortingState(orderBy, fields);
  }, [config, fields, rawOrder]);

  const onSortingChange = useCallback(
    (updater: Updater<SortingState>) => {
      if (!config || config.syncSearchParams === false) {
        return;
      }
      const nextOrderBy = sortingStateToOrderBy(updater, sorting ?? [], fields);

      void navigate({
        search: ((prev: Record<string, unknown>) => ({
          ...prev,
          [paramKey]: nextOrderBy,
        })) as never,
        replace: config.replace ?? true,
        ...(config.resetScroll !== undefined
          ? { resetScroll: config.resetScroll }
          : {}),
      });
    },
    [config, fields, navigate, paramKey, sorting],
  );

  return {
    sorting,
    onSortingChange: isSyncEnabled ? onSortingChange : undefined,
  };
}

export const routerSortingFeature: TableFeature = {
  initColumnInstanceData(column) {
    wrapSortableHeader(column);
  },
};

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
  columnMeta: metaHelper<ColumnMeta>(),
  rowSortingFeature,
  routerSortingFeature,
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

  return (
    <BaseColumnHeader
      table={table}
      column={column}
      title={title}
      className={className}
    />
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
  useAppTable: useBaseAppTable,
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

export const useAppTable: typeof useBaseAppTable = (tableOptions, selector) => {
  const { sorting, onSortingChange } = useRouterSorting(
    tableOptions.columns,
    tableOptions.routerSorting,
  );

  const mergedOptions = useMemo(() => {
    if (!onSortingChange) {
      return tableOptions;
    }
    return {
      ...tableOptions,
      state: {
        ...(sorting !== undefined ? { sorting } : {}),
        ...tableOptions.state,
      },
      onSortingChange: tableOptions.onSortingChange ?? onSortingChange,
    };
  }, [tableOptions, sorting, onSortingChange]);

  return useBaseAppTable(mergedOptions, selector);
};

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
