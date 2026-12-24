import type { SortingState, Updater } from "@tanstack/react-table";

export type SortFieldMap = Readonly<Record<string, string>>;

interface ParsedOrderClause {
  id: string;
  field: string;
  desc: boolean;
}

function parseOrderClause(
  clause: string,
  fields: SortFieldMap,
): ParsedOrderClause | undefined {
  const trimmed = clause.trim();
  if (!trimmed) {
    return undefined;
  }
  const isDesc = trimmed.endsWith(" desc");
  const field = isDesc ? trimmed.slice(0, -" desc".length).trim() : trimmed;
  if (!field) {
    return undefined;
  }
  const entry = Object.entries(fields).find(([, f]) => f === field);
  if (!entry) {
    return undefined;
  }
  return { id: entry[0], field, desc: isDesc };
}

function formatOrderClause(field: string, desc: boolean): string {
  return desc ? `${field} desc` : field;
}

function parseValidOrderClauses(
  value: string,
  fields: SortFieldMap,
): ParsedOrderClause[] {
  const seen = new Set<string>();
  const clauses: ParsedOrderClause[] = [];

  for (const part of value.split(",")) {
    const parsed = parseOrderClause(part, fields);
    if (!parsed || seen.has(parsed.field)) {
      continue;
    }
    seen.add(parsed.field);
    clauses.push(parsed);
  }

  return clauses;
}

export function readOrder(
  value: unknown,
  fields: SortFieldMap,
): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const clauses = parseValidOrderClauses(value, fields);
  if (clauses.length === 0) {
    return undefined;
  }
  return clauses.map((c) => formatOrderClause(c.field, c.desc)).join(",");
}

export function orderByToSortingState(
  orderBy: string | undefined,
  fields: SortFieldMap,
): SortingState {
  if (!orderBy) {
    return [];
  }
  return parseValidOrderClauses(orderBy, fields).map((c) => ({
    id: c.id,
    desc: c.desc,
  }));
}

export function sortingStateToOrderBy(
  updater: Updater<SortingState>,
  current: SortingState,
  fields: SortFieldMap,
): string | undefined {
  const next = typeof updater === "function" ? updater(current) : updater;
  const seen = new Set<string>();
  const parts: string[] = [];

  for (const sort of next) {
    const field = fields[sort.id];
    if (!field || seen.has(field)) {
      continue;
    }
    seen.add(field);
    parts.push(formatOrderClause(field, sort.desc));
  }

  return parts.length > 0 ? parts.join(",") : undefined;
}
