import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { expect, test } from "@rstest/core";
import { render } from "@testing-library/react";
import { type ReactNode } from "react";
import {
  DataTable,
  createAppColumnHelper,
  useAppTable,
} from "@/components/tampin/ui/data-table";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

interface UserRow {
  id: string;
  name: string;
}

interface InvoiceRow {
  id: string;
  total: string;
}

const userColumnHelper = createAppColumnHelper<UserRow>();
const userColumns = userColumnHelper.columns([
  userColumnHelper.accessor("name", {
    header: "Name",
    cell: (info) => info.getValue(),
  }),
]);

const invoiceColumnHelper = createAppColumnHelper<InvoiceRow>();
const invoiceColumns = invoiceColumnHelper.columns([
  invoiceColumnHelper.accessor("total", {
    header: "Total",
    cell: (info) => info.getValue(),
  }),
]);

function UsersTable({
  data,
  emptyState,
}: {
  data: UserRow[];
  emptyState?: ReactNode;
}) {
  const table = useAppTable({ data, columns: userColumns });
  return <DataTable table={table} emptyState={emptyState} />;
}

function InvoicesTable({ data }: { data: InvoiceRow[] }) {
  const table = useAppTable({ data, columns: invoiceColumns }, (state) => ({
    rowCount: Object.keys(state).length,
  }));
  return <DataTable table={table} />;
}

test("renders distinct row types with generic DataTable", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[{ id: "u1", name: "Ada" }]} />
      <InvoicesTable data={[{ id: "i1", total: "$42.00" }]} />
    </I18nProvider>,
  );

  expect(view.getByText("Name")).toBeTruthy();
  expect(view.getByText("Ada")).toBeTruthy();
  expect(view.getByText("Total")).toBeTruthy();
  expect(view.getByText("$42.00")).toBeTruthy();
});

test("renders default empty state when no rows and emptyState is omitted", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} />
    </I18nProvider>,
  );

  expect(view.getByText("No results found.")).toBeTruthy();
});

test("falls back to default empty state when emptyState is null", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} emptyState={null} />
    </I18nProvider>,
  );

  expect(view.getByText("No results found.")).toBeTruthy();
});

test("renders custom emptyState when provided", () => {
  const view = render(
    <I18nProvider i18n={i18n}>
      <UsersTable data={[]} emptyState={<span>No matching records.</span>} />
    </I18nProvider>,
  );

  expect(view.getByText("No matching records.")).toBeTruthy();
  expect(view.queryByText("No results found.")).toBeNull();
});
