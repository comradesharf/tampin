import type { SortingState, Updater } from "@tanstack/react-table";

export type SortFieldMap = Readonly<Record<string, string>>;

export function readOrder(
  value: unknown,
  fields: SortFieldMap,
): string | undefined {
  return typeof value === "string" &&
    Object.values(fields).some(
      (field) => value === field || value === `${field} desc`,
    )
    ? value
    : undefined;
}

export function orderByToSortingState(
  orderBy: string | undefined,
  fields: SortFieldMap,
): SortingState {
  if (!orderBy) {
    return [];
  }
  const isDesc = orderBy.endsWith(" desc");
  const field = isDesc ? orderBy.slice(0, -" desc".length) : orderBy;
  const entry = Object.entries(fields).find(([, f]) => f === field);
  if (!entry) {
    return [];
  }
  return [{ id: entry[0], desc: isDesc }];
}

export function sortingStateToOrderBy(
  updater: Updater<SortingState>,
  current: SortingState,
  fields: SortFieldMap,
): string | undefined {
  const next = typeof updater === "function" ? updater(current) : updater;
  const first = next[0];
  if (!first) {
    return undefined;
  }
  const field = fields[first.id];
  if (!field) {
    return undefined;
  }
  return first.desc ? `${field} desc` : field;
}
