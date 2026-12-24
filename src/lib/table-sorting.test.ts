import { expect, test } from "@rstest/core";
import {
  orderByToSortingState,
  readOrder,
  type SortFieldMap,
  sortingStateToOrderBy,
} from "./table-sorting";

const fields = {
  name: "first_name",
  role: "role",
  userCount: "user_count",
} as const satisfies SortFieldMap;

test("readOrder parses single and multi-column AIP-132 values", () => {
  expect(readOrder("role", fields)).toBe("role");
  expect(readOrder("user_count desc", fields)).toBe("user_count desc");
  expect(readOrder("role, first_name desc", fields)).toBe(
    "role,first_name desc",
  );
  expect(readOrder("  role ,  user_count desc  ", fields)).toBe(
    "role,user_count desc",
  );
});

test("readOrder drops invalid and duplicate clauses and returns undefined if none remain", () => {
  expect(readOrder("invalid,role,first_name desc,role desc", fields)).toBe(
    "role,first_name desc",
  );
  expect(readOrder("unknown,also_unknown desc", fields)).toBeUndefined();
  expect(readOrder("", fields)).toBeUndefined();
  expect(readOrder(123, fields)).toBeUndefined();
  expect(readOrder(undefined, fields)).toBeUndefined();
});

test("orderByToSortingState maps multi-column order_by to SortingState", () => {
  expect(orderByToSortingState(undefined, fields)).toEqual([]);
  expect(orderByToSortingState("", fields)).toEqual([]);
  expect(orderByToSortingState("role", fields)).toEqual([
    { id: "role", desc: false },
  ]);
  expect(orderByToSortingState("role,first_name desc,unknown", fields)).toEqual(
    [
      { id: "role", desc: false },
      { id: "name", desc: true },
    ],
  );
});

test("sortingStateToOrderBy serializes direct arrays and updater functions", () => {
  expect(
    sortingStateToOrderBy(
      [
        { id: "role", desc: false },
        { id: "name", desc: true },
      ],
      [],
      fields,
    ),
  ).toBe("role,first_name desc");

  expect(
    sortingStateToOrderBy(
      (prev) => [...prev, { id: "userCount", desc: true }],
      [{ id: "role", desc: false }],
      fields,
    ),
  ).toBe("role,user_count desc");

  expect(
    sortingStateToOrderBy(
      [
        { id: "unknown", desc: false },
        { id: "role", desc: true },
        { id: "role", desc: false },
      ],
      [],
      fields,
    ),
  ).toBe("role desc");

  expect(sortingStateToOrderBy([], [{ id: "role", desc: false }], fields)).toBe(
    undefined,
  );
});
